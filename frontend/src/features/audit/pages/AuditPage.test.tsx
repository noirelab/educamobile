import { describe, expect, it } from 'vitest'
import { screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { server } from '@/test/server'
import { renderWithRoutes } from '@/test/renderWithRoutes'
import { AuditPage } from './AuditPage'

const API = 'http://api.test'

const ROUTES = [{ path: '/audit', element: <AuditPage /> }]

describe('AuditPage', () => {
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
