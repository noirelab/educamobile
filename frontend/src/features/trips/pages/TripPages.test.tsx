import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/server'
import { renderWithRoutes } from '@/test/renderWithRoutes'
import type { RealtimeMessage } from '@/shared/realtime/socket'
import { TripDetailPage } from './TripDetailPage'
import { TripListPage } from './TripListPage'

const channel = vi.hoisted(() => ({ handler: null as null | ((m: RealtimeMessage) => void) }))

vi.mock('@/shared/realtime/useChannel', () => ({
  useChannel: (_canal: string | null, onMessage: (m: RealtimeMessage) => void) => {
    channel.handler = onMessage
    return 'live'
  },
}))

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TileLayer: () => null,
  Polyline: () => null,
  Tooltip: () => null,
  Marker: ({ title }: { title?: string }) => <span data-testid="marker">{title}</span>,
  useMap: () => ({ fitBounds: () => undefined }),
}))

const API = 'http://api.test'

const TRIP = {
  id: 70,
  rota_id: 4,
  data: '2026-11-28',
  turno: 'manha',
  sentido: 'ida',
  escola_id: 2,
  veiculo_id: 8,
  motorista_id: 12,
  monitor_id: null,
  status: 'agendada',
  iniciada_em: null,
  concluida_em: null,
  cancelada_em: null,
  motivo_cancelamento: null,
  totais: null,
}

const ROUTES = [
  { path: '/trips', element: <TripListPage /> },
  { path: '/trips/:id', element: <TripDetailPage /> },
]

function mockLookups() {
  server.use(
    http.get(`${API}/rotas`, () => HttpResponse.json([{ id: 4, nome: 'Rota Norte' }])),
    http.get(`${API}/veiculos`, () => HttpResponse.json({ total: 0, itens: [] })),
    http.get(`${API}/motoristas`, () => HttpResponse.json({ total: 0, itens: [] })),
  )
}

describe('trip pages', () => {
  it('generates the day trips and refreshes the list', async () => {
    mockLookups()
    let generated = false
    server.use(
      http.get(`${API}/viagens`, () => HttpResponse.json(generated ? [TRIP] : [])),
      http.post(`${API}/viagens/gerar`, () => {
        generated = true
        return HttpResponse.json([TRIP])
      }),
    )
    renderWithRoutes('/trips', ROUTES, 'gestor')
    const user = userEvent.setup()

    expect(await screen.findByText('Nenhuma viagem nesta data')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Gerar viagens do dia' }))
    expect(await screen.findByText('Rota Norte')).toBeInTheDocument()
    expect(screen.getByText('Agendada')).toBeInTheDocument()
  })

  it('cancels only after confirming with a reason', async () => {
    mockLookups()
    let body: Record<string, unknown> | undefined
    server.use(
      http.get(`${API}/viagens/70`, () => HttpResponse.json(TRIP)),
      http.get(`${API}/viagens/70/lista`, () => HttpResponse.json({ viagem: TRIP, modo: 'embarque', paradas: [], alunos: [] })),
      http.get(`${API}/viagens/70/eventos`, () => HttpResponse.json([])),
      http.post(`${API}/viagens/70/cancelar`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ viagem: { ...TRIP, status: 'cancelada' }, responsaveis_avisados: 3 })
      }),
    )
    renderWithRoutes('/trips/70', ROUTES, 'gestor')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Cancelar viagem' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar cancelamento' }))
    expect(await within(dialog).findByText('Informe o motivo')).toBeInTheDocument()
    expect(body).toBeUndefined()
    await user.type(within(dialog).getByLabelText('Motivo'), 'Ônibus quebrado')
    await user.click(within(dialog).getByRole('button', { name: 'Confirmar cancelamento' }))
    await waitFor(() => expect(body).toEqual({ motivo: 'Ônibus quebrado' }))
  })

  it('refreshes the status when the trip channel reports a change', async () => {
    mockLookups()
    let status = 'agendada'
    server.use(
      http.get(`${API}/viagens/70`, () => HttpResponse.json({ ...TRIP, status })),
      http.get(`${API}/viagens/70/lista`, () => HttpResponse.json({ viagem: TRIP, modo: 'embarque', paradas: [], alunos: [] })),
      http.get(`${API}/viagens/70/eventos`, () => HttpResponse.json([])),
    )
    renderWithRoutes('/trips/70', ROUTES, 'gestor')

    expect(await screen.findByText('Agendada')).toBeInTheDocument()
    status = 'em_andamento'
    channel.handler?.({ canal: 'viagem:70', tipo: 'viagem_status', status: 'em_andamento' })
    expect(await screen.findByText('Em andamento')).toBeInTheDocument()
  })
})
