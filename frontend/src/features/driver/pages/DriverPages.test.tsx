import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/server'
import { renderWithRoutes } from '@/test/renderWithRoutes'
import { DriverHomePage } from './DriverHomePage'
import { TripRunPage } from './TripRunPage'

vi.mock('@/shared/realtime/useChannel', () => ({ useChannel: () => 'live' }))

const API = 'http://api.test'

const TRIP = {
  id: 70,
  rota_id: 4,
  data: '2026-11-28',
  turno: 'manha',
  sentido: 'ida',
  escola_id: 2,
  veiculo_id: 8,
  motorista_id: 1,
  monitor_id: null,
  status: 'em_andamento',
  iniciada_em: '2026-11-28T06:30:00Z',
  concluida_em: null,
  cancelada_em: null,
  motivo_cancelamento: null,
  totais: null,
}

const STOPS = [
  { parada_id: 1, ordem: 1, nome: 'Parada Centro', horario_previsto: '06:40', raio_cerca_m: 50, latitude: 0, longitude: 0 },
  { parada_id: 2, ordem: 2, nome: 'Parada Norte', horario_previsto: '06:50', raio_cerca_m: 50, latitude: 0, longitude: 0 },
]

function student(id: number, nome: string, parada_id: number, status: string) {
  return {
    estudante_id: id,
    nome,
    foto_url: null,
    parada_id,
    parada_nome: STOPS.find((stop) => stop.parada_id === parada_id)?.nome ?? null,
    ordem: parada_id,
    status,
    fora_da_lista: false,
    ausencia_avisada_depois: false,
    observacoes_cuidado: null,
  }
}

const ROUTES = [
  { path: '/driver', element: <DriverHomePage /> },
  { path: '/driver/trips/:id', element: <TripRunPage /> },
]

function mockList(alunos: ReturnType<typeof student>[], trip = TRIP) {
  server.use(
    http.get(`${API}/viagens/70/lista`, () => HttpResponse.json({ viagem: trip, modo: 'embarque', paradas: STOPS, alunos })),
  )
}

describe('driver area', () => {
  it('lists today trips', async () => {
    server.use(http.get(`${API}/motorista/viagens-hoje`, () => HttpResponse.json([TRIP])))
    server.use(http.get(`${API}/motorista/eu/habilitacao`, () => HttpResponse.json({ data: '2026-11-28', pode_dirigir: true, motivos: [] })))
    renderWithRoutes('/driver', ROUTES, 'motorista')

    expect(await screen.findByRole('heading', { name: 'Minhas viagens' })).toBeInTheDocument()
    expect(await screen.findByText('Ida · Manhã')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Abrir/ })).toHaveAttribute('href', '/driver/trips/70')
  })

  it('shows the empty state', async () => {
    server.use(http.get(`${API}/motorista/viagens-hoje`, () => HttpResponse.json([])))
    server.use(http.get(`${API}/motorista/eu/habilitacao`, () => HttpResponse.json({ data: '2026-11-28', pode_dirigir: true, motivos: [] })))
    renderWithRoutes('/driver', ROUTES, 'motorista')

    expect(await screen.findByText('Nenhuma viagem para hoje.')).toBeInTheDocument()
  })

  it('starts a scheduled trip', async () => {
    let started = false
    mockList([student(50, 'Lucas', 1, 'aguardando')], { ...TRIP, status: 'agendada' })
    server.use(
      http.post(`${API}/viagens/70/iniciar`, () => {
        started = true
        return HttpResponse.json(TRIP)
      }),
    )
    renderWithRoutes('/driver/trips/70', ROUTES, 'motorista')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Iniciar viagem' }))
    await waitFor(() => expect(started).toBe(true))
  })

  it('sends one boarding event even on a double tap', async () => {
    const bodies: { eventos: Record<string, unknown>[] }[] = []
    mockList([student(50, 'Lucas', 1, 'aguardando')])
    server.use(
      http.post(`${API}/viagens/70/eventos`, async ({ request }) => {
        bodies.push((await request.json()) as (typeof bodies)[number])
        await new Promise((resolve) => setTimeout(resolve, 50))
        return HttpResponse.json([{ id: 'x', resultado: 'aceito', motivo: null, anomalia: null }])
      }),
    )
    renderWithRoutes('/driver/trips/70', ROUTES, 'motorista')
    const user = userEvent.setup()

    const button = await screen.findByRole('button', { name: 'Embarcou: Lucas' })
    await user.dblClick(button)
    await waitFor(() => expect(bodies).toHaveLength(1))
    expect(bodies[0].eventos[0]).toMatchObject({ tipo: 'embarque', estudante_id: 50, parada_id: 1 })
  })

  it('shows a rejected event on the student row', async () => {
    mockList([student(50, 'Lucas', 1, 'aguardando')])
    server.use(
      http.post(`${API}/viagens/70/eventos`, () =>
        HttpResponse.json([{ id: 'x', resultado: 'rejeitado', motivo: 'Fora da cerca da parada', anomalia: null }]),
      ),
    )
    renderWithRoutes('/driver/trips/70', ROUTES, 'motorista')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Embarcou: Lucas' }))
    const row = screen.getByText('Lucas').closest('li') as HTMLElement
    expect(await within(row).findByText('Fora da cerca da parada')).toBeInTheDocument()
  })

  it('needs the empty bus check before concluding and shows who is still on board', async () => {
    const calls: string[] = []
    mockList([student(50, 'Lucas', 1, 'embarcou')])
    server.use(
      http.post(`${API}/viagens/70/eventos`, async ({ request }) => {
        const body = (await request.json()) as { eventos: { tipo: string }[] }
        calls.push(body.eventos[0].tipo)
        return HttpResponse.json([{ id: 'x', resultado: 'aceito', motivo: null, anomalia: null }])
      }),
      http.post(`${API}/viagens/70/concluir`, () => {
        calls.push('concluir')
        return HttpResponse.json(
          { detail: { mensagem: 'A viagem não pode ser concluída', pendencias: ['Lucas: ainda está a bordo'] } },
          { status: 409 },
        )
      }),
    )
    renderWithRoutes('/driver/trips/70', ROUTES, 'motorista')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Concluir viagem' }))
    const dialog = await screen.findByRole('dialog')
    const confirm = within(dialog).getByRole('button', { name: 'Concluir' })
    expect(confirm).toBeDisabled()
    await user.click(within(dialog).getByLabelText('Conferi: ônibus vazio'))
    await user.click(confirm)

    expect(await within(dialog).findByText('Lucas: ainda está a bordo')).toBeInTheDocument()
    expect(calls).toEqual(['onibus_vazio', 'concluir'])
  })

  it('asks confirmation before the emergency', async () => {
    let sent = false
    mockList([student(50, 'Lucas', 1, 'embarcou')])
    server.use(
      http.post(`${API}/viagens/70/emergencia`, () => {
        sent = true
        return HttpResponse.json({ alerta_id: 1, gestores_avisados: 2, responsaveis_avisados: 1 })
      }),
    )
    renderWithRoutes('/driver/trips/70', ROUTES, 'motorista')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Emergência' }))
    expect(sent).toBe(false)
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Acionar emergência' }))
    await waitFor(() => expect(sent).toBe(true))
  })

  it('reuses the event id when retrying after a network failure', async () => {
    const ids: string[] = []
    let fail = true
    mockList([student(50, 'Lucas', 1, 'aguardando')])
    server.use(
      http.post(`${API}/viagens/70/eventos`, async ({ request }) => {
        const body = (await request.json()) as { eventos: { id: string }[] }
        ids.push(body.eventos[0].id)
        if (fail) {
          fail = false
          return HttpResponse.error()
        }
        return HttpResponse.json([{ id: 'x', resultado: 'aceito', motivo: null, anomalia: null }])
      }),
    )
    renderWithRoutes('/driver/trips/70', ROUTES, 'motorista')
    const user = userEvent.setup()

    const button = await screen.findByRole('button', { name: 'Embarcou: Lucas', exact: true } as never)
    await user.click(button)
    await screen.findByText('Não foi possível conectar ao servidor')
    await user.click(screen.getByRole('button', { name: 'Embarcou: Lucas' }))
    await waitFor(() => expect(ids).toHaveLength(2))
    expect(ids[1]).toBe(ids[0])
  })

  it('shows a refused start on the screen', async () => {
    mockList([student(50, 'Lucas', 1, 'aguardando')], { ...TRIP, status: 'agendada' })
    server.use(
      http.post(`${API}/viagens/70/iniciar`, () => HttpResponse.json({ detail: 'Veículo com vistoria vencida' }, { status: 409 })),
    )
    renderWithRoutes('/driver/trips/70', ROUTES, 'motorista')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Iniciar viagem' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Veículo com vistoria vencida')
  })
})
