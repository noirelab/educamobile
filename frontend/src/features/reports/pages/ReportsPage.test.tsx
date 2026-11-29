import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/server'
import { renderWithRoutes } from '@/test/renderWithRoutes'
import { AuditPage } from '@/features/audit/pages/AuditPage'
import { SettingsPage } from '@/features/settings/pages/SettingsPage'
import { RequireAccess } from '@/shared/auth/RequireAccess'
import { ReportsPage } from './ReportsPage'

const API = 'http://api.test'

const ROUTES = [
  { path: '/reports', element: <ReportsPage /> },
  {
    path: '/settings',
    element: (
      <RequireAccess resource="settings" level="write">
        <SettingsPage />
      </RequireAccess>
    ),
  },
  { path: '/audit', element: <AuditPage /> },
]

describe('reports, settings and audit', () => {
  it('downloads the trips report as CSV for the period', async () => {
    let url: URL | undefined
    server.use(
      http.get(`${API}/relatorios/viagens`, ({ request }) => {
        url = new URL(request.url)
        return new HttpResponse('x', { headers: { 'Content-Disposition': 'attachment; filename="viagens.csv"' } })
      }),
    )
    const createUrl = vi.fn(() => 'blob:x')
    URL.createObjectURL = createUrl
    URL.revokeObjectURL = vi.fn()
    renderWithRoutes('/reports', ROUTES, 'gestor')
    const user = userEvent.setup()

    const from = await screen.findByLabelText('De')
    await user.clear(from)
    await user.type(from, '2026-11-01')
    const to = screen.getByLabelText('Até')
    await user.clear(to)
    await user.type(to, '2026-11-30')
    await user.click(screen.getByRole('button', { name: 'Baixar Viagens' }))

    await waitFor(() => expect(url?.searchParams.get('formato')).toBe('csv'))
    expect(url?.searchParams.get('de')).toBe('2026-11-01')
    expect(url?.searchParams.get('ate')).toBe('2026-11-30')
    expect(createUrl).toHaveBeenCalled()
  })

  it('saves an edited alert setting', async () => {
    let body: unknown
    server.use(
      http.get(`${API}/configuracao/alertas`, () =>
        HttpResponse.json([{ chave: 'recebimento_escola_min', valor: 15, descricao: 'Minutos para a escola confirmar' }]),
      ),
      http.put(`${API}/configuracao/alertas`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json([{ chave: 'recebimento_escola_min', valor: 20, descricao: 'Minutos para a escola confirmar' }])
      }),
    )
    renderWithRoutes('/settings', ROUTES, 'admin')
    const user = userEvent.setup()

    const input = await screen.findByLabelText('Minutos para a escola confirmar')
    await user.clear(input)
    await user.type(input, '20')
    await user.click(screen.getByRole('button', { name: 'Salvar configuração' }))
    await waitFor(() => expect(body).toEqual({ valores: { recebimento_escola_min: 20 } }))
  })

  it('blocks the gestor from settings', async () => {
    renderWithRoutes('/settings', ROUTES, 'gestor')

    expect(await screen.findByText('Você não tem permissão para acessar esta página')).toBeInTheDocument()
  })

  it('lists audit records', async () => {
    server.use(
      http.get(`${API}/auditoria`, () =>
        HttpResponse.json([{ id: 1, em: '2026-11-28T10:00:00Z', usuario_id: 1, acao: 'login', recurso: null, recurso_id: null, ip: '10.0.0.1', detalhes: null }]),
      ),
    )
    renderWithRoutes('/audit', ROUTES, 'admin')

    expect(await screen.findByText('login')).toBeInTheDocument()
    expect(screen.getByText('10.0.0.1')).toBeInTheDocument()
  })
})
