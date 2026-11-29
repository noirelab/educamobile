import { describe, expect, it } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/server'
import { renderWithRoutes } from '@/test/renderWithRoutes'
import { RequireAccess } from '@/shared/auth/RequireAccess'
import { SettingsPage } from './SettingsPage'

const API = 'http://api.test'

const ROUTES = [
  {
    path: '/settings',
    element: (
      <RequireAccess resource="settings" level="write">
        <SettingsPage />
      </RequireAccess>
    ),
  },
]

describe('SettingsPage', () => {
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
})
