import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { server } from '@/test/server'
import { renderWithRoutes } from '@/test/renderWithRoutes'
import { RouteEditorPage } from './RouteEditorPage'

const API = 'http://api.test'

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TileLayer: () => null,
  Polyline: () => null,
  Popup: () => null,
  Marker: ({
    title,
    eventHandlers,
  }: {
    title?: string
    eventHandlers?: { click?: () => void }
  }) =>
    eventHandlers?.click ? (
      <button type="button" aria-label={`Marcador ${title}`} onClick={() => eventHandlers.click?.()} />
    ) : null,
  useMapEvents: () => null,
  useMap: () => ({ fitBounds: () => undefined }),
}))

const STOPS = [
  { id: 1, nome: 'Parada Centro', localizacao: { latitude: -25.4, longitude: -49.2 } },
  { id: 2, nome: 'Parada Norte', localizacao: { latitude: -25.3, longitude: -49.1 } },
  { id: 3, nome: 'Parada Sul', localizacao: { latitude: -25.5, longitude: -49.3 } },
]

const ROUTE = {
  id: 4,
  nome: 'Rota Norte',
  escola_id: 2,
  turno: 'manha',
  sentido: 'ida',
  veiculo_id: null,
  motorista_id: null,
  distancia_m: 4493,
  paradas: [STOPS[0], STOPS[1]],
  trajeto: {
    type: 'LineString',
    coordinates: [
      [-49.2, -25.4],
      [-49.1, -25.3],
    ],
  },
}

const EMPTY_ROUTE: RouteFixture = { id: 5, nome: 'Rota Vazia', distancia_m: null, paradas: [], trajeto: null }

const ROUTES = [{ path: '/routes/:id', element: <RouteEditorPage /> }, { path: '/routes', element: <p>Lista de rotas</p> }]

type RouteFixture = { id: number; nome: string; distancia_m: number | null; paradas: typeof STOPS; trajeto: unknown; [key: string]: unknown }

function mockBase(route: RouteFixture = ROUTE) {
  server.use(
    http.get(`${API}/rotas/${route.id}`, () => HttpResponse.json(route)),
    http.get(`${API}/paradas`, () => HttpResponse.json(STOPS)),
    http.get(`${API}/veiculos`, () =>
      HttpResponse.json({ total: 1, itens: [{ id: 8, placa: 'ABC1D23', capacidade: 30, modelo: 'Micro', ano: 2020, vistoria_valida_ate: null, ativo: true, vistoria_vencida: false }] }),
    ),
    http.get(`${API}/motoristas`, () =>
      HttpResponse.json({ total: 1, itens: [{ usuario_id: 12, nome: 'Carlos Souza', cnh_final: '1234', categoria_cnh: 'D', cnh_valida_ate: '2030-01-01', curso_transporte_escolar_ate: '2030-01-01', habilitacao: 'ok' }] }),
    ),
    http.get(`${API}/rotas/${route.id}/inscricoes`, () =>
      HttpResponse.json([
        { id: 1, estudante_id: 50, estudante_nome: 'Lucas Ferreira', rota_id: route.id, parada_id: 1, dias_semana: [0, 1, 2, 3, 4], vigencia_inicio: '2026-11-01', vigencia_fim: null, ativa: true },
      ]),
    ),
    http.get(`${API}/estudantes`, () =>
      HttpResponse.json({ total: 2, itens: [
        { id: 50, nome: 'Lucas Ferreira', data_nascimento: '2015-01-01', escola_id: 2, turno: 'manha', parada_id: 1, observacoes_cuidado: null, tem_foto: false },
        { id: 51, nome: 'Ana Lima', data_nascimento: '2016-01-01', escola_id: 2, turno: 'manha', parada_id: 2, observacoes_cuidado: null, tem_foto: false },
      ] }),
    ),
  )
}

describe('RouteEditorPage', () => {
  it('saves the current order and shows the distance before and after', async () => {
    mockBase()
    let body: unknown
    server.use(
      http.put(`${API}/rotas/4/paradas`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ ...ROUTE, distancia_m: 3980, paradas: [STOPS[0], STOPS[1], STOPS[2]] })
      }),
    )
    renderWithRoutes('/routes/4', ROUTES, 'admin')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Marcador Parada Sul' }))
    await user.click(screen.getByRole('button', { name: 'Salvar sequência' }))

    await waitFor(() => expect(body).toEqual({ parada_ids: [1, 2, 3] }))
    expect(await screen.findByText('4.493 m → 3.980 m')).toBeInTheDocument()
  })

  it('shows a 409 on the name field when renaming to a taken name', async () => {
    mockBase()
    server.use(
      http.patch(`${API}/rotas/4`, () =>
        HttpResponse.json({ detail: 'Nome já existe' }, { status: 409 }),
      ),
    )
    renderWithRoutes('/routes/4', ROUTES, 'admin')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Renomear' }))
    const dialog = await screen.findByRole('dialog', { name: 'Renomear rota' })
    await user.clear(within(dialog).getByLabelText('Nome'))
    await user.type(within(dialog).getByLabelText('Nome'), 'Rota Sul')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar' }))

    expect(await within(dialog).findByText('Conflito com outra rota')).toBeInTheDocument()
    expect(within(dialog).getByLabelText('Nome')).toHaveAttribute('aria-invalid', 'true')
  })

  it('always shows the straight line disclaimer', async () => {
    mockBase()
    renderWithRoutes('/routes/4', ROUTES, 'admin')

    expect(await screen.findByText('Trajeto em linha reta entre paradas')).toBeInTheDocument()
  })

  it('shows the hint when the route has no stops', async () => {
    mockBase(EMPTY_ROUTE)
    renderWithRoutes('/routes/5', ROUTES, 'admin')

    expect(await screen.findByText('Adicione paradas clicando no mapa')).toBeInTheDocument()
  })

  it('adds a stop on map click without changing the saved order until saved', async () => {
    mockBase()
    renderWithRoutes('/routes/4', ROUTES, 'admin')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Marcador Parada Sul' }))

    expect(await screen.findByRole('button', { name: 'Remover Parada Sul' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Salvar sequência' })).toBeEnabled()
  })

  it('saves the default vehicle and driver with PATCH', async () => {
    mockBase()
    let body: Record<string, unknown> | undefined
    server.use(
      http.patch(`${API}/rotas/4`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ ...ROUTE, veiculo_id: 8, motorista_id: 12 })
      }),
    )
    renderWithRoutes('/routes/4', ROUTES, 'gestor')
    const user = userEvent.setup()

    await user.selectOptions(await screen.findByLabelText('Veículo padrão'), await screen.findByRole('option', { name: 'ABC1D23 · Micro' }))
    await user.selectOptions(screen.getByLabelText('Motorista padrão'), await screen.findByRole('option', { name: 'Carlos Souza' }))
    await user.click(screen.getByRole('button', { name: 'Salvar escala' }))

    await waitFor(() => expect(body).toEqual({ veiculo_id: 8, motorista_id: 12 }))
  })

  it('adds a student to the enrollments and saves the full list', async () => {
    mockBase()
    let body: { inscricoes: Record<string, unknown>[] } | undefined
    server.use(
      http.put(`${API}/rotas/4/inscricoes`, async ({ request }) => {
        body = (await request.json()) as typeof body
        return HttpResponse.json([])
      }),
    )
    renderWithRoutes('/routes/4', ROUTES, 'gestor')
    const user = userEvent.setup()

    const panel = (await screen.findByRole('heading', { name: 'Estudantes inscritos' })).closest('section') as HTMLElement
    expect(await within(panel).findByText('Lucas Ferreira')).toBeInTheDocument()
    await user.selectOptions(within(panel).getByLabelText('Adicionar estudante'), await within(panel).findByRole('option', { name: 'Ana Lima' }))
    await user.click(within(panel).getByRole('button', { name: 'Salvar inscrições' }))

    await waitFor(() => expect(body?.inscricoes).toHaveLength(2))
    expect(body?.inscricoes[0]).toMatchObject({ estudante_id: 50, parada_id: 1, vigencia_inicio: '2026-11-01' })
    expect(body?.inscricoes[1]).toMatchObject({ estudante_id: 51, parada_id: 2, dias_semana: [0, 1, 2, 3, 4] })
  })

  it('tells the stop order is manual', async () => {
    mockBase()
    renderWithRoutes('/routes/4', ROUTES, 'gestor')

    expect(await screen.findByText('A ordem das paradas é definida manualmente.')).toBeInTheDocument()
  })
})
