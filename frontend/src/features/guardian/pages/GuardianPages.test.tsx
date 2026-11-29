import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/server'
import { renderWithRoutes } from '@/test/renderWithRoutes'
import type { ChannelState, RealtimeMessage } from '@/shared/realtime/socket'
import { ChildPage } from './ChildPage'
import { GuardianHomePage } from './GuardianHomePage'
import { InvitePage } from './InvitePage'
import { NotificationsPage } from './NotificationsPage'

const channel = vi.hoisted(() => ({
  handler: null as null | ((m: RealtimeMessage) => void),
  state: 'live' as ChannelState,
  canal: null as string | null,
}))

vi.mock('@/shared/realtime/useChannel', () => ({
  useChannel: (canal: string | null, onMessage: (m: RealtimeMessage) => void) => {
    channel.canal = canal
    channel.handler = onMessage
    return canal ? channel.state : 'closed'
  },
}))

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => <div data-testid="map">{children}</div>,
  TileLayer: () => null,
  Tooltip: () => null,
  Marker: ({ position }: { position: [number, number] }) => <span data-testid="bus">{position.join(',')}</span>,
  useMap: () => ({ setView: () => undefined, fitBounds: () => undefined }),
}))

const API = 'http://api.test'

const ROUTES = [
  { path: '/invite', element: <InvitePage /> },
  { path: '/login', element: <p>Tela de login</p> },
  { path: '/guardian', element: <GuardianHomePage /> },
  { path: '/guardian/children/:id', element: <ChildPage /> },
  { path: '/guardian/notifications', element: <NotificationsPage /> },
]

const TODAY = {
  estudante_id: 50,
  nome: 'Lucas',
  data: '2026-11-28',
  viagens: [
    {
      viagem_id: 70,
      sentido: 'ida',
      turno: 'manha',
      status_viagem: 'em_andamento',
      situacao_do_filho: 'embarcou',
      parada_nome: 'Parada Centro',
      onibus: { placa: 'ABC1D23', motorista_nome: 'Carlos' },
      posicao: { latitude: -25.4, longitude: -49.2, registrada_em: '2026-11-28T10:00:00Z', velocidade_kmh: 30 } as Record<string, unknown> | null,
      previsao: null,
    },
  ],
}

function mockChild(today: object = TODAY) {
  server.use(
    http.get(`${API}/responsavel/filhos/50`, () =>
      HttpResponse.json({
        estudante_id: 50,
        nome: 'Lucas',
        parada: { id: 1, nome: 'Parada Centro' },
        contato_emergencia: { nome: 'Maria', telefone: '41999990000', parentesco: 'Avó' },
      }),
    ),
    http.get(`${API}/responsavel/filhos/50/hoje`, () => HttpResponse.json(today)),
    http.get(`${API}/ausencias`, () => HttpResponse.json([])),
  )
}

describe('guardian area', () => {
  it('accepts an invite and goes to the login', async () => {
    let body: unknown
    server.use(
      http.post(`${API}/auth/convites/aceitar`, async ({ request }) => {
        body = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderWithRoutes('/invite', ROUTES, 'responsavel')
    const user = userEvent.setup()

    await user.type(await screen.findByLabelText('Código do convite'), 'ABCD-1234')
    await user.type(screen.getByLabelText('Crie uma senha'), 'Senha-forte-123')
    await user.type(screen.getByLabelText('Repita a senha'), 'Senha-forte-123')
    await user.click(screen.getByRole('button', { name: 'Criar acesso' }))

    expect(await screen.findByText('Tela de login')).toBeInTheDocument()
    expect(body).toEqual({ codigo: 'ABCD-1234', senha: 'Senha-forte-123' })
  })

  it('shows the API message for an invalid code', async () => {
    server.use(
      http.post(`${API}/auth/convites/aceitar`, () => HttpResponse.json({ detail: 'Convite inválido ou vencido' }, { status: 409 })),
    )
    renderWithRoutes('/invite', ROUTES, 'responsavel')
    const user = userEvent.setup()

    await user.type(await screen.findByLabelText('Código do convite'), 'XXXX')
    await user.type(screen.getByLabelText('Crie uma senha'), 'Senha-forte-123')
    await user.type(screen.getByLabelText('Repita a senha'), 'Senha-forte-123')
    await user.click(screen.getByRole('button', { name: 'Criar acesso' }))

    expect(await screen.findByText('Convite inválido ou vencido')).toBeInTheDocument()
  })

  it('accepts the consent term for a child', async () => {
    let body: unknown
    let pending = true
    server.use(
      http.get(`${API}/responsavel/filhos`, () =>
        HttpResponse.json([{ estudante_id: 50, nome: 'Lucas', parentesco: 'Mãe', consentimento_pendente: pending }]),
      ),
      http.get(`${API}/notificacoes`, () => HttpResponse.json([])),
      http.post(`${API}/responsavel/filhos/50/consentimento`, async ({ request }) => {
        body = await request.json()
        pending = false
        return HttpResponse.json({})
      }),
    )
    renderWithRoutes('/guardian', ROUTES, 'responsavel')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Aceitar termo' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Li e aceito' }))
    await waitFor(() => expect(body).toEqual({ versao_termo: '2026-11' }))
    expect(await screen.findByRole('link', { name: /Lucas/ })).toHaveAttribute('href', '/guardian/children/50')
  })

  it('moves the bus on a position message and shows the emergency contact read-only', async () => {
    channel.state = 'live'
    mockChild()
    renderWithRoutes('/guardian/children/50', ROUTES, 'responsavel')

    expect(await screen.findByText('Embarcou')).toBeInTheDocument()
    expect(screen.getByText('Maria (Avó) · 41999990000')).toBeInTheDocument()
    expect(screen.getByText('Para trocar, fale com a secretaria.')).toBeInTheDocument()
    expect(screen.getByTestId('bus')).toHaveTextContent('-25.4,-49.2')
    expect(channel.canal).toBe('viagem:70')
    channel.handler?.({ canal: 'viagem:70', tipo: 'posicao', latitude: -25.5, longitude: -49.3 })
    await waitFor(() => expect(screen.getByTestId('bus')).toHaveTextContent('-25.5,-49.3'))
  })

  it('hides the map without an error when the channel is refused', async () => {
    channel.state = 'refused'
    mockChild({ ...TODAY, viagens: [{ ...TODAY.viagens[0], posicao: null }] })
    renderWithRoutes('/guardian/children/50', ROUTES, 'responsavel')

    expect(await screen.findByText('Mapa disponível só durante a viagem.')).toBeInTheDocument()
    expect(screen.queryByTestId('map')).not.toBeInTheDocument()
    channel.state = 'live'
  })

  it('creates an absence notice', async () => {
    let body: unknown
    mockChild({ ...TODAY, viagens: [] })
    server.use(
      http.post(`${API}/ausencias`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json({ id: 1, estudante_id: 50, data: '2026-12-01', sentido: null }, { status: 201 })
      }),
    )
    renderWithRoutes('/guardian/children/50', ROUTES, 'responsavel')
    const user = userEvent.setup()

    const date = await screen.findByLabelText('Dia da ausência')
    await user.clear(date)
    await user.type(date, '2026-12-01')
    await user.click(screen.getByRole('button', { name: 'Avisar ausência' }))
    await waitFor(() => expect(body).toEqual({ estudante_id: 50, data: '2026-12-01', sentido: null }))
  })

  it('marks a notification as read when opened', async () => {
    let read = false
    server.use(
      http.get(`${API}/notificacoes`, () =>
        HttpResponse.json([
          { id: 3, tipo: 'embarque', titulo: 'Embarcou', mensagem: 'Seu filho embarcou', viagem_id: 70, estudante_id: 50, criado_em: '2026-11-28T10:00:00Z', enviada_em: null, lido_em: null },
        ]),
      ),
      http.post(`${API}/notificacoes/3/lida`, () => {
        read = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderWithRoutes('/guardian/notifications', ROUTES, 'responsavel')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: /Embarcou/ }))
    await waitFor(() => expect(read).toBe(true))
  })
})
