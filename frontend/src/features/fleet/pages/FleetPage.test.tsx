import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/server'
import { renderWithRoutes } from '@/test/renderWithRoutes'
import type { RealtimeMessage } from '@/shared/realtime/socket'
import { FleetPage } from './FleetPage'

const channel = vi.hoisted(() => ({ handler: null as null | ((m: RealtimeMessage) => void), canal: '' }))

vi.mock('@/shared/realtime/useChannel', () => ({
  useChannel: (canal: string, onMessage: (m: RealtimeMessage) => void) => {
    channel.canal = canal
    channel.handler = onMessage
    return 'live'
  },
}))

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TileLayer: () => null,
  Tooltip: () => null,
  Marker: ({ title }: { title?: string }) => <span data-testid="bus">{title}</span>,
  useMap: () => ({ fitBounds: () => undefined }),
}))

const API = 'http://api.test'

const ITEM = {
  viagem_id: 70,
  rota_id: 4,
  rota_nome: 'Rota Norte',
  escola_id: 2,
  turno: 'manha',
  sentido: 'ida',
  status: 'em_andamento',
  placa: 'ABC1D23',
  motorista_nome: 'Carlos',
  posicao: { viagem_id: 70, latitude: -25.4, longitude: -49.2, registrada_em: '2026-11-28T10:00:00Z', velocidade_kmh: 30 },
  atraso_min: 4,
  alunos_a_bordo: 7,
  alertas_abertos: 1,
}

const ROUTES = [{ path: '/fleet', element: <FleetPage /> }]

describe('FleetPage', () => {
  it('shows one bus per trip with position and the counts', async () => {
    server.use(
      http.get(`${API}/painel/frota`, () =>
        HttpResponse.json([ITEM, { ...ITEM, viagem_id: 71, rota_nome: 'Rota Sul', status: 'agendada', posicao: null, alunos_a_bordo: 0 }]),
      ),
      http.get(`${API}/alertas`, () => HttpResponse.json([])),
    )
    renderWithRoutes('/fleet', ROUTES, 'gestor')

    expect(await screen.findAllByTestId('bus')).toHaveLength(1)
    expect(screen.getByText('Rota Sul')).toBeInTheDocument()
    expect(screen.getByLabelText('Em andamento: 1')).toBeInTheDocument()
    expect(screen.getByLabelText('Crianças a bordo: 7')).toBeInTheDocument()
    expect(channel.canal).toBe('frota')
  })

  it('refetches when the fleet channel sends a message', async () => {
    let calls = 0
    server.use(
      http.get(`${API}/painel/frota`, () => {
        calls += 1
        return HttpResponse.json([ITEM])
      }),
      http.get(`${API}/alertas`, () => HttpResponse.json([])),
    )
    renderWithRoutes('/fleet', ROUTES, 'gestor')

    await screen.findByText('Rota Norte')
    channel.handler?.({ canal: 'frota', tipo: 'posicao' })
    await vi.waitFor(() => expect(calls).toBeGreaterThan(1))
  })

  it('shows the empty state', async () => {
    server.use(
      http.get(`${API}/painel/frota`, () => HttpResponse.json([])),
      http.get(`${API}/alertas`, () => HttpResponse.json([])),
    )
    renderWithRoutes('/fleet', ROUTES, 'gestor')

    expect(await screen.findByText('Nenhuma viagem hoje.')).toBeInTheDocument()
  })
})
