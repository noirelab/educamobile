import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/server'
import { renderWithRoutes } from '@/test/renderWithRoutes'
import { UserCreatePage } from './UserCreatePage'

const API = 'http://api.test'

const ROUTES = [{ path: '/users', element: <UserCreatePage /> }]

const ESCOLAS = [{ id: 2, nome: 'EMEF Centro', codigo_inep: null, endereco: null, localizacao: { latitude: 0, longitude: 0 }, raio_cerca_m: 150, confirma_recebimento: true }]

const SENHA = 'Senha-forte-123'

async function fillBase(user: ReturnType<typeof userEvent.setup>, perfil: string) {
  await user.type(screen.getByLabelText('Nome'), 'Ana Souza')
  await user.type(screen.getByLabelText('E-mail'), 'ana@educa.test')
  await user.selectOptions(screen.getByLabelText('Perfil'), perfil)
}

describe('UserCreatePage', () => {
  it('tells that guardians come in by invitation', async () => {
    renderWithRoutes('/users', ROUTES, 'admin')
    expect(
      await screen.findByText('Responsáveis não são cadastrados aqui: eles entram por convite, vinculados ao estudante'),
    ).toBeInTheDocument()
  })

  it('rejects a password under 10 characters and does not post', async () => {
    let called = false
    server.use(
      http.post(`${API}/usuarios`, () => {
        called = true
        return HttpResponse.json({}, { status: 201 })
      }),
    )
    renderWithRoutes('/users', ROUTES, 'admin')
    const user = userEvent.setup()
    await screen.findByLabelText('Nome')
    await fillBase(user, 'admin')
    await user.type(screen.getByLabelText('Senha'), 'curta')
    await user.type(screen.getByLabelText('Confirmar senha'), 'curta')
    await user.click(screen.getByRole('button', { name: 'Criar usuário' }))

    expect((await screen.findAllByText('Mínimo de 10 caracteres')).length).toBeGreaterThan(0)
    expect(called).toBe(false)
  })

  it('rejects a password over 128 characters', async () => {
    renderWithRoutes('/users', ROUTES, 'admin')
    const user = userEvent.setup()
    await screen.findByLabelText('Nome')
    await fillBase(user, 'admin')
    const senha = 'a'.repeat(129)
    await user.click(screen.getByLabelText('Senha'))
    await user.paste(senha)
    await user.click(screen.getByLabelText('Confirmar senha'))
    await user.paste(senha)
    await user.click(screen.getByRole('button', { name: 'Criar usuário' }))

    expect(await screen.findByText('Máximo de 128 caracteres')).toBeInTheDocument()
  })

  it('shows As senhas não conferem and does not post', async () => {
    let called = false
    server.use(
      http.post(`${API}/usuarios`, () => {
        called = true
        return HttpResponse.json({}, { status: 201 })
      }),
    )
    renderWithRoutes('/users', ROUTES, 'admin')
    const user = userEvent.setup()
    await screen.findByLabelText('Nome')
    await fillBase(user, 'admin')
    await user.type(screen.getByLabelText('Senha'), SENHA)
    await user.type(screen.getByLabelText('Confirmar senha'), 'Outra-senha-123')
    await user.click(screen.getByRole('button', { name: 'Criar usuário' }))

    expect(await screen.findByText('As senhas não conferem')).toBeInTheDocument()
    expect(called).toBe(false)
  })

  it('reacts to typing in the password strength meter', async () => {
    renderWithRoutes('/users', ROUTES, 'admin')
    const user = userEvent.setup()
    await screen.findByLabelText('Nome')
    await user.type(screen.getByLabelText('Senha'), 'abcdefghij')
    expect(await screen.findByText('Fraca')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Senha'), 'K1-')
    expect(await screen.findByText('Forte')).toBeInTheDocument()
  })

  it('posts the payload, shows the summary and resets with Criar outro', async () => {
    let body: unknown
    server.use(
      http.post(`${API}/usuarios`, async ({ request }) => {
        body = await request.json()
        return HttpResponse.json(
          { id: 9, nome: 'Ana Souza', email: 'ana@educa.test', perfil: 'motorista', ativo: true },
          { status: 201 },
        )
      }),
    )
    renderWithRoutes('/users', ROUTES, 'admin')
    const user = userEvent.setup()
    await screen.findByLabelText('Nome')
    await fillBase(user, 'motorista')
    await user.type(screen.getByLabelText('Senha'), SENHA)
    await user.type(screen.getByLabelText('Confirmar senha'), SENHA)
    await user.click(screen.getByRole('button', { name: 'Criar usuário' }))

    expect(await screen.findByText('Usuário criado')).toBeInTheDocument()
    expect(body).toEqual({
      nome: 'Ana Souza',
      email: 'ana@educa.test',
      perfil: 'motorista',
      senha: SENHA,
    })
    const summary = screen.getByText('Usuário criado').closest('section') as HTMLElement
    expect(within(summary).getByText('Ana Souza')).toBeInTheDocument()
    expect(within(summary).getByText('ana@educa.test')).toBeInTheDocument()
    expect(within(summary).getByText('Motorista')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Criar outro' }))
    expect(await screen.findByLabelText('Nome')).toHaveValue('')
    expect(screen.getByLabelText('E-mail')).toHaveValue('')
  })

  it('shows a duplicate email conflict on the email field', async () => {
    server.use(
      http.post(`${API}/usuarios`, () => HttpResponse.json({ detail: 'E-mail já cadastrado' }, { status: 409 })),
    )
    renderWithRoutes('/users', ROUTES, 'admin')
    const user = userEvent.setup()
    await screen.findByLabelText('Nome')
    await fillBase(user, 'gestor')
    await user.type(screen.getByLabelText('Senha'), SENHA)
    await user.type(screen.getByLabelText('Confirmar senha'), SENHA)
    await user.click(screen.getByRole('button', { name: 'Criar usuário' }))

    expect(await screen.findByText('E-mail já cadastrado')).toBeInTheDocument()
    await waitFor(() => expect(screen.getByLabelText('E-mail')).toHaveAttribute('aria-invalid', 'true'))
  })

  it('requires a school for the escola profile and sends escola_id', async () => {
    let body: Record<string, unknown> | undefined
    server.use(
      http.get(`${API}/escolas`, () => HttpResponse.json(ESCOLAS)),
      http.post(`${API}/usuarios`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json({ id: 9, nome: 'Ana Souza', email: 'ana@educa.test', perfil: 'escola', ativo: true, escola_id: 2 }, { status: 201 })
      }),
    )
    renderWithRoutes('/users', ROUTES, 'gestor')
    const user = userEvent.setup()
    await screen.findByLabelText('Nome')
    await fillBase(user, 'escola')
    await user.type(screen.getByLabelText('Senha'), SENHA)
    await user.type(screen.getByLabelText('Confirmar senha'), SENHA)
    await user.click(screen.getByRole('button', { name: 'Criar usuário' }))

    expect(await screen.findByText('Informe a escola')).toBeInTheDocument()
    expect(body).toBeUndefined()

    await user.selectOptions(screen.getByLabelText('Escola'), await screen.findByRole('option', { name: 'EMEF Centro' }))
    await user.click(screen.getByRole('button', { name: 'Criar usuário' }))
    await waitFor(() => expect(body).toMatchObject({ perfil: 'escola', escola_id: 2 }))
  })
})
