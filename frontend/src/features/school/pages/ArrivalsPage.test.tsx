import { describe, expect, it } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/server'
import { renderWithRoutes } from '@/test/renderWithRoutes'
import { ArrivalsPage } from './ArrivalsPage'

const API = 'http://api.test'

const ROUTES = [{ path: '/school', element: <ArrivalsPage /> }]

function arrival(alunos: { estudante_id: number; nome: string; situacao: string }[]) {
  return [
    {
      viagem_id: 70,
      rota: 'Rota Norte',
      placa: 'ABC1D23',
      status: 'em_andamento',
      alunos: alunos.map((aluno) => ({ ...aluno, desembarcou_em: null, recebido_em: null })),
    },
  ]
}

describe('ArrivalsPage', () => {
  it('confirms only dropped off children', async () => {
    let body: unknown
    let received = false
    server.use(
      http.get(`${API}/escola/chegadas`, () =>
        HttpResponse.json(
          arrival([
            { estudante_id: 50, nome: 'Lucas', situacao: received ? 'recebido' : 'aguardando' },
            { estudante_id: 51, nome: 'Ana', situacao: 'a_caminho' },
          ]),
        ),
      ),
      http.post(`${API}/viagens/70/recebimentos`, async ({ request }) => {
        body = await request.json()
        received = true
        return HttpResponse.json({ recebidos: 1, ja_recebidos: 0 })
      }),
    )
    renderWithRoutes('/school', ROUTES, 'escola')
    const user = userEvent.setup()

    expect(await screen.findByText('Rota Norte')).toBeInTheDocument()
    expect(screen.queryByRole('checkbox', { name: 'Ana' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'Lucas' }))
    await user.click(screen.getByRole('button', { name: 'Confirmar recebimento (1)' }))

    await waitFor(() => expect(body).toEqual({ estudante_ids: [50] }))
    expect(await screen.findByText('Recebido')).toBeInTheDocument()
  })

  it('shows the empty state', async () => {
    server.use(http.get(`${API}/escola/chegadas`, () => HttpResponse.json([])))
    renderWithRoutes('/school', ROUTES, 'escola')

    expect(await screen.findByText('Nenhuma chegada prevista hoje.')).toBeInTheDocument()
  })
})
