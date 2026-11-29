import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/server'
import { renderWithRoutes } from '@/test/renderWithRoutes'
import { UserListPage } from './UserListPage'

const API = 'http://api.test'

const ROUTES = [{ path: '/users', element: <UserListPage /> }]

const USERS = [
  { id: 12, nome: 'Carlos Souza', email: 'carlos@x.test', perfil: 'motorista', ativo: true, escola_id: null },
  { id: 13, nome: 'Paula Lima', email: 'paula@x.test', perfil: 'escola', ativo: false, escola_id: 2 },
]

describe('UserListPage', () => {
  it('filters by profile', async () => {
    const seen: string[] = []
    server.use(
      http.get(`${API}/usuarios`, ({ request }) => {
        seen.push(new URL(request.url).searchParams.get('perfil') ?? '')
        return HttpResponse.json({ total: 2, itens: USERS })
      }),
    )
    renderWithRoutes('/users', ROUTES, 'gestor')
    const user = userEvent.setup()

    expect(await screen.findByText('Carlos Souza')).toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText('Perfil'), 'motorista')
    await waitFor(() => expect(seen).toContain('motorista'))
  })

  it('deactivates after confirmation and reactivates directly', async () => {
    const calls: string[] = []
    server.use(
      http.get(`${API}/usuarios`, () => HttpResponse.json({ total: 2, itens: USERS })),
      http.post(`${API}/usuarios/12/desativar`, () => {
        calls.push('desativar')
        return HttpResponse.json({ ...USERS[0], ativo: false })
      }),
      http.post(`${API}/usuarios/13/reativar`, () => {
        calls.push('reativar')
        return HttpResponse.json({ ...USERS[1], ativo: true })
      }),
    )
    renderWithRoutes('/users', ROUTES, 'gestor')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Desativar Carlos Souza' }))
    expect(calls).toEqual([])
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Desativar' }))
    await waitFor(() => expect(calls).toEqual(['desativar']))
    await user.click(screen.getByRole('button', { name: 'Reativar Paula Lima' }))
    await waitFor(() => expect(calls).toEqual(['desativar', 'reativar']))
  })
})
