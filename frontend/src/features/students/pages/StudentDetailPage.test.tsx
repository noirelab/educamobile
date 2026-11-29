import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/server'
import { renderWithRoutes } from '@/test/renderWithRoutes'
import { StudentDetailPage } from './StudentDetailPage'

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TileLayer: () => null,
  Marker: () => null,
  useMapEvents: () => null,
  useMap: () => ({ fitBounds: () => undefined }),
}))

const API = 'http://api.test'

const ROUTES = [{ path: '/students/:id', element: <StudentDetailPage /> }]

const ESTUDANTE = {
  id: 1,
  nome: 'Lucas Ferreira',
  data_nascimento: '2015-01-01',
  escola_id: 2,
  turno: 'tarde',
  parada_id: 5,
  observacoes_cuidado: 'Alergia a amendoim',
  tem_foto: false,
}

function mockApi() {
  server.use(
    http.get(`${API}/estudantes/1`, () => HttpResponse.json(ESTUDANTE)),
    http.get(`${API}/escolas`, () =>
      HttpResponse.json([{
        id: 2,
        nome: 'EMEF Centro',
        codigo_inep: null,
        endereco: null,
        localizacao: { latitude: -25.4, longitude: -49.2 },
      }]),
    ),
    http.get(`${API}/estudantes/1/responsaveis`, () =>
      HttpResponse.json([
        { responsavel_id: 30, estudante_id: 1, parentesco: 'Mãe', principal: true, consentimento_em: null, consentimento_versao: null },
      ]),
    ),
    http.get(`${API}/usuarios`, () =>
      HttpResponse.json({ total: 1, itens: [{ id: 30, nome: 'Paula Ferreira', email: 'p@x.test', perfil: 'responsavel', ativo: true, escola_id: null }] }),
    ),
    http.get(`${API}/paradas`, () =>
      HttpResponse.json([{ id: 5, nome: 'Parada Centro', localizacao: { latitude: -25.43, longitude: -49.27 } }]),
    ),
  )
}

describe('StudentDetailPage', () => {
  it('shows school, shift, stop and care notes, and never a home location', async () => {
    mockApi()
    renderWithRoutes('/students/1', ROUTES, 'gestor')

    expect(await screen.findByRole('heading', { name: 'Lucas Ferreira' })).toBeInTheDocument()
    expect(await screen.findByText('EMEF Centro')).toBeInTheDocument()
    expect(screen.getByText('Tarde')).toBeInTheDocument()
    expect(await screen.findByText('Parada Centro')).toBeInTheDocument()
    expect(screen.getByText('Alergia a amendoim')).toBeInTheDocument()
    expect(screen.queryByText('Localização')).not.toBeInTheDocument()
    expect(screen.queryByText('Responsável')).not.toBeInTheDocument()
  })

  it('lets only the admin delete', async () => {
    mockApi()
    renderWithRoutes('/students/1', ROUTES, 'gestor')

    expect(await screen.findByRole('link', { name: 'Editar' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Excluir' })).not.toBeInTheDocument()
  })

  it('lists guardians with name and consent state', async () => {
    mockApi()
    renderWithRoutes('/students/1', ROUTES, 'gestor')

    const panel = (await screen.findByRole('heading', { name: 'Responsáveis' })).closest('section') as HTMLElement
    expect(await within(panel).findByText('Paula Ferreira')).toBeInTheDocument()
    expect(within(panel).getByText('Mãe · principal')).toBeInTheDocument()
    expect(within(panel).getByText('Termo pendente')).toBeInTheDocument()
  })

  it('shows the invite code once after creating the invite', async () => {
    mockApi()
    let body: Record<string, unknown> | undefined
    server.use(
      http.post(`${API}/convites`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(
          { id: 4, codigo: 'ABCD-1234', email: 'joao@x.test', estudante_id: 1, expira_em: '2026-12-05T00:00:00Z' },
          { status: 201 },
        )
      }),
    )
    renderWithRoutes('/students/1', ROUTES, 'gestor')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Convidar responsável' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText('Nome'), 'João Ferreira')
    await user.type(within(dialog).getByLabelText('E-mail'), 'joao@x.test')
    await user.type(within(dialog).getByLabelText('Parentesco'), 'Pai')
    await user.click(within(dialog).getByRole('button', { name: 'Gerar convite' }))

    expect(await within(dialog).findByText('ABCD-1234')).toBeInTheDocument()
    expect(within(dialog).getByText('Envie este código ao responsável. Ele não aparece de novo.')).toBeInTheDocument()
    expect(body).toMatchObject({ nome: 'João Ferreira', email: 'joao@x.test', estudante_id: 1, parentesco: 'Pai' })
  })

  it('asks for confirmation before removing a guardian', async () => {
    mockApi()
    let removed = false
    server.use(
      http.delete(`${API}/estudantes/1/responsaveis/30`, () => {
        removed = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    renderWithRoutes('/students/1', ROUTES, 'gestor')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Remover Paula Ferreira' }))
    expect(removed).toBe(false)
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Remover' }))
    await waitFor(() => expect(removed).toBe(true))
  })

  it('shows the emergency contact', async () => {
    mockApi()
    server.use(
      http.get(`${API}/estudantes/1`, () =>
        HttpResponse.json({
          ...ESTUDANTE,
          contato_emergencia_nome: 'Maria',
          contato_emergencia_telefone: '41999990000',
          contato_emergencia_parentesco: 'Avó',
        }),
      ),
    )
    renderWithRoutes('/students/1', ROUTES, 'gestor')

    expect(await screen.findByText('Maria (Avó) · 41999990000')).toBeInTheDocument()
  })
})
