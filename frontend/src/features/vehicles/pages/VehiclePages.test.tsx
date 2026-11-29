import { describe, expect, it } from 'vitest'
import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/server'
import { renderWithRoutes } from '@/test/renderWithRoutes'
import { VehicleDetailPage } from './VehicleDetailPage'
import { VehicleFormPage } from './VehicleFormPage'
import { VehicleListPage } from './VehicleListPage'

const API = 'http://api.test'

const VEHICLE = {
  id: 8,
  placa: 'ABC1D23',
  capacidade: 30,
  modelo: 'Micro-ônibus',
  ano: 2020,
  vistoria_valida_ate: '2027-01-01',
  ativo: true,
  vistoria_vencida: false,
}

const ROUTES = [
  { path: '/vehicles', element: <VehicleListPage /> },
  { path: '/vehicles/new', element: <VehicleFormPage /> },
  { path: '/vehicles/:id', element: <VehicleDetailPage /> },
  { path: '/vehicles/:id/edit', element: <VehicleFormPage /> },
]

describe('vehicle pages', () => {
  it('lists vehicles with an expired inspection badge', async () => {
    server.use(
      http.get(`${API}/veiculos`, () =>
        HttpResponse.json({ total: 2, itens: [VEHICLE, { ...VEHICLE, id: 9, placa: 'XYZ9Z99', vistoria_vencida: true }] }),
      ),
    )
    renderWithRoutes('/vehicles', ROUTES, 'gestor')

    expect(await screen.findByText('ABC1D23')).toBeInTheDocument()
    expect(screen.getByText('Vistoria vencida')).toBeInTheDocument()
  })

  it('creates a vehicle', async () => {
    let body: Record<string, unknown> | undefined
    server.use(
      http.post(`${API}/veiculos`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>
        return HttpResponse.json(VEHICLE, { status: 201 })
      }),
      http.get(`${API}/veiculos/8`, () => HttpResponse.json(VEHICLE)),
    )
    renderWithRoutes('/vehicles/new', ROUTES, 'gestor')
    const user = userEvent.setup()

    await user.type(await screen.findByLabelText('Placa'), 'ABC1D23')
    await user.type(screen.getByLabelText('Modelo'), 'Micro-ônibus')
    await user.type(screen.getByLabelText('Ano'), '2020')
    await user.type(screen.getByLabelText('Capacidade'), '30')
    await user.type(screen.getByLabelText('Vistoria válida até'), '2027-01-01')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    await waitFor(() =>
      expect(body).toEqual({
        placa: 'ABC1D23',
        modelo: 'Micro-ônibus',
        ano: 2020,
        capacidade: 30,
        vistoria_valida_ate: '2027-01-01',
        ativo: true,
      }),
    )
  })

  it('shows the tracker token once', async () => {
    server.use(
      http.get(`${API}/veiculos/8`, () => HttpResponse.json(VEHICLE)),
      http.post(`${API}/veiculos/8/token-rastreador`, () => HttpResponse.json({ token: 'trk_secret' })),
    )
    renderWithRoutes('/vehicles/8', ROUTES, 'gestor')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Gerar token do rastreador' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Gerar' }))
    expect(await within(dialog).findByText('trk_secret')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Concluído' }))
    await waitFor(() => expect(screen.queryByText('trk_secret')).not.toBeInTheDocument())
  })

  it('asks for confirmation before deleting', async () => {
    let removed = false
    server.use(
      http.get(`${API}/veiculos/8`, () => HttpResponse.json(VEHICLE)),
      http.delete(`${API}/veiculos/8`, () => {
        removed = true
        return new HttpResponse(null, { status: 204 })
      }),
      http.get(`${API}/veiculos`, () => HttpResponse.json({ total: 0, itens: [] })),
    )
    renderWithRoutes('/vehicles/8', ROUTES, 'gestor')
    const user = userEvent.setup()

    await user.click(await screen.findByRole('button', { name: 'Excluir' }))
    expect(removed).toBe(false)
    await user.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Excluir' }))
    await waitFor(() => expect(removed).toBe(true))
  })
})
