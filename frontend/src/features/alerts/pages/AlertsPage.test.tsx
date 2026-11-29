import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/server'
import { renderWithRoutes } from '@/test/renderWithRoutes'
import { AlertsPage } from './AlertsPage'

vi.mock('@/shared/realtime/useChannel', () => ({ useChannel: () => 'live' }))

const API = 'http://api.test'

const ALERT = {
  id: 5,
  viagem_id: 70,
  tipo: 'sem_sinal',
  severidade: 'critico',
  mensagem: 'Ônibus sem sinal há 5 minutos com crianças a bordo',
  criado_em: '2026-11-28T10:00:00Z',
  reconhecido_em: null,
  reconhecido_por_id: null,
  resolvido_em: null,
  resolvido_por_id: null,
  resolvido_automaticamente: false,
  dados: null,
  situacao: 'aberto',
}

const ROUTES = [{ path: '/alerts', element: <AlertsPage /> }]

describe('AlertsPage', () => {
  it('asks only open alerts by default and acknowledges one', async () => {
    const params: (string | null)[] = []
    let acknowledged = false
    server.use(
      http.get(`${API}/alertas`, ({ request }) => {
        params.push(new URL(request.url).searchParams.get('abertos'))
        return HttpResponse.json([acknowledged ? { ...ALERT, situacao: 'reconhecido', reconhecido_em: '2026-11-28T10:01:00Z' } : ALERT])
      }),
      http.post(`${API}/alertas/5/reconhecer`, () => {
        acknowledged = true
        return HttpResponse.json({ ...ALERT, situacao: 'reconhecido' })
      }),
    )
    renderWithRoutes('/alerts', ROUTES, 'gestor')
    const user = userEvent.setup()

    expect(await screen.findByText(ALERT.mensagem)).toBeInTheDocument()
    expect(params[0]).toBe('true')
    await user.click(screen.getByRole('button', { name: 'Reconhecer' }))
    expect(await screen.findByText('Reconhecido')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Resolver' })).toBeInTheDocument()
  })

  it('includes resolved alerts when the filter changes', async () => {
    const params: (string | null)[] = []
    server.use(
      http.get(`${API}/alertas`, ({ request }) => {
        params.push(new URL(request.url).searchParams.get('abertos'))
        return HttpResponse.json([])
      }),
    )
    renderWithRoutes('/alerts', ROUTES, 'gestor')
    const user = userEvent.setup()

    expect(await screen.findByText('Nenhum alerta aberto')).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Mostrar'), 'all')
    await waitFor(() => expect(params).toContain('false'))
  })
})
