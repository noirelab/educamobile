import { describe, expect, it, vi } from 'vitest'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/server'
import { renderWithRoutes } from '@/test/renderWithRoutes'
import { ReportsPage } from './ReportsPage'

const API = 'http://api.test'

const ROUTES = [{ path: '/reports', element: <ReportsPage /> }]

describe('ReportsPage', () => {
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
})
