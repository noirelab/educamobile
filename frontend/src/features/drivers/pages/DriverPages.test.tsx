import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/server'
import { renderWithRoutes } from '@/test/renderWithRoutes'
import { DriverDetailPage } from './DriverDetailPage'
import { DriverFormPage } from './DriverFormPage'
import { DriverListPage } from './DriverListPage'

const API = 'http://api.test'

const SUMMARY = {
  usuario_id: 12,
  nome: 'Carlos Souza',
  cnh_final: '1234',
  categoria_cnh: 'D',
  cnh_valida_ate: '2030-01-01',
  curso_transporte_escolar_ate: '2030-01-01',
  habilitacao: { data: '2026-11-28', pode_dirigir: true, motivos: [] },
}

const DETAIL = {
  usuario_id: 12,
  nome: 'Carlos Souza',
  email: 'carlos@x.test',
  cnh: '12345678901',
  categoria_cnh: 'D',
  cnh_valida_ate: '2030-01-01',
  curso_transporte_escolar_ate: '2030-01-01',
  habilitacao: { data: '2026-11-28', pode_dirigir: true, motivos: [] },
}

const ROUTES = [
  { path: '/drivers', element: <DriverListPage /> },
  { path: '/drivers/new', element: <DriverFormPage /> },
  { path: '/drivers/:id', element: <DriverDetailPage /> },
  { path: '/drivers/:id/edit', element: <DriverFormPage /> },
]

describe('driver pages', () => {
  it('flags documents about to expire', async () => {
    server.use(
      http.get(`${API}/motoristas`, () => HttpResponse.json({ total: 1, itens: [SUMMARY] })),
      http.get(`${API}/motoristas/vencendo`, () =>
        HttpResponse.json([{ usuario_id: 12, nome: 'Carlos Souza', documento: 'cnh', vence_em: '2026-12-10', dias_restantes: 12 }]),
      ),
    )
    renderWithRoutes('/drivers', ROUTES, 'gestor')

    expect(await screen.findByText('Carlos Souza')).toBeInTheDocument()
    expect(await screen.findByText('CNH vence em 12 dias')).toBeInTheDocument()
  })

  it('registers a driver for a user with the motorista profile', async () => {
    let body: Record<string, unknown> | undefined
    server.use(
      http.get(`${API}/usuarios`, () =>
        HttpResponse.json({ total: 1, itens: [{ id: 12, nome: 'Carlos Souza', email: 'c@x.test', perfil: 'motorista', ativo: true, escola_id: null }] }),
      ),
      http.post(`${API}/motoristas`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(DETAIL, { status: 201 })
      }),
      http.get(`${API}/motoristas/12`, () => HttpResponse.json(DETAIL)),
    )
    renderWithRoutes('/drivers/new', ROUTES, 'gestor')
    const user = userEvent.setup()

    await user.selectOptions(await screen.findByLabelText('Usuário'), await screen.findByRole('option', { name: 'Carlos Souza' }))
    await user.type(screen.getByLabelText('Número da CNH'), '12345678901')
    await user.type(screen.getByLabelText('CNH válida até'), '2030-01-01')
    await user.type(screen.getByLabelText('Curso de transporte escolar até'), '2030-01-01')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    await waitFor(() =>
      expect(body).toEqual({
        usuario_id: 12,
        cnh: '12345678901',
        categoria_cnh: 'D',
        cnh_valida_ate: '2030-01-01',
        curso_transporte_escolar_ate: '2030-01-01',
      }),
    )
  })

  it('shows why the driver cannot drive and the API refusal on delete', async () => {
    server.use(
      http.get(`${API}/motoristas/12`, () =>
        HttpResponse.json({ ...DETAIL, habilitacao: { data: '2026-11-28', pode_dirigir: false, motivos: ['CNH vencida'] } }),
      ),
      http.delete(`${API}/motoristas/12`, () =>
        HttpResponse.json({ detail: 'Motorista com viagem em andamento' }, { status: 409 }),
      ),
    )
    renderWithRoutes('/drivers/12', ROUTES, 'gestor')
    const user = userEvent.setup()

    expect(await screen.findByText('CNH vencida')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Excluir' }))
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Excluir' }))
    expect(await screen.findByText('Motorista com viagem em andamento')).toBeInTheDocument()
  })
})
