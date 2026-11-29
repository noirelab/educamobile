import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { server } from '@/test/server'
import { getRefreshToken, getToken, saveSession, setToken } from '@/shared/auth/session'
import { api, apiDownload, onUnauthorized } from '@/shared/api/client'

describe('api client', () => {
  it('sends bearer token and calls onUnauthorized on 401', async () => {
    setToken('abc')
    const spy = vi.fn()
    onUnauthorized(spy)
    server.use(http.get('*/escolas', ({ request }) =>
      request.headers.get('Authorization') === 'Bearer abc' ? new HttpResponse(null, { status: 401 }) : HttpResponse.json([])))
    await expect(api('/escolas')).rejects.toMatchObject({ status: 401 })
    expect(spy).toHaveBeenCalledOnce()
  })

  it('returns undefined on 204', async () => {
    server.use(http.delete('*/escolas/1', () => new HttpResponse(null, { status: 204 })))
    await expect(api('/escolas/1', { method: 'DELETE' })).resolves.toBeUndefined()
  })

  it('does not call onUnauthorized for login 401', async () => {
    const spy = vi.fn()
    onUnauthorized(spy)
    server.use(http.post('*/auth/login', () => HttpResponse.json({ detail: 'E-mail ou senha incorretos' }, { status: 401 })))
    await expect(api('/auth/login', { method: 'POST', form: new URLSearchParams({ username: 'a', password: 'b' }) }))
      .rejects.toMatchObject({ status: 401, detail: 'E-mail ou senha incorretos' })
    expect(spy).not.toHaveBeenCalled()
  })

  it('sends multipart without forcing a content type', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 204 }))
    const form = new FormData()
    form.append('foto', new Blob(['x']), 'foto.jpg')
    await api('/estudantes/1/foto', { method: 'PUT', multipart: form })
    const init = fetchSpy.mock.calls[0][1] as RequestInit
    expect(init.body).toBe(form)
    expect((init.headers as Record<string, string>)['Content-Type']).toBeUndefined()
    fetchSpy.mockRestore()
  })

  it('downloads a file with its name and the bearer token', async () => {
    setToken('abc')
    let auth = ''
    server.use(http.get('*/relatorios/viagens', ({ request }) => {
      auth = request.headers.get('Authorization') ?? ''
      return new HttpResponse('a;b', { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="viagens.csv"' } })
    }))
    const file = await apiDownload('/relatorios/viagens', { formato: 'csv' })
    expect(auth).toBe('Bearer abc')
    expect(file.filename).toBe('viagens.csv')
    expect(await file.blob.text()).toBe('a;b')
  })

  it('omits undefined query params', async () => {
    let seen = ''
    server.use(http.get('*/escolas', ({ request }) => {
      seen = new URL(request.url).search
      return HttpResponse.json([])
    }))
    await api('/escolas', { query: { limit: 200, offset: 0, nome: undefined, ativo: true } })
    expect(seen).toBe('?limit=200&offset=0&ativo=true')
  })

  it('sends json body with content type', async () => {
    let body: unknown = null
    let type = ''
    server.use(http.post('*/escolas', async ({ request }) => {
      type = request.headers.get('Content-Type') ?? ''
      body = await request.json()
      return HttpResponse.json({ id: 1 }, { status: 201 })
    }))
    await expect(api('/escolas', { method: 'POST', json: { nome: 'X' } })).resolves.toEqual({ id: 1 })
    expect(type).toContain('application/json')
    expect(body).toEqual({ nome: 'X' })
  })

  it('sends form as urlencoded', async () => {
    let type = ''
    let text = ''
    server.use(http.post('*/auth/login', async ({ request }) => {
      type = request.headers.get('Content-Type') ?? ''
      text = await request.text()
      return HttpResponse.json({ access_token: 't' })
    }))
    await api('/auth/login', { method: 'POST', form: new URLSearchParams({ username: 'a@b.c', password: 'x y' }) })
    expect(type).toContain('application/x-www-form-urlencoded')
    expect(text).toBe('username=a%40b.c&password=x+y')
  })

  it('throws ApiError with status 0 on network failure', async () => {
    server.use(http.get('*/escolas', () => HttpResponse.error()))
    await expect(api('/escolas')).rejects.toMatchObject({ status: 0 })
  })

  it('defaults base url to http://localhost:8000 when env is empty', async () => {
    vi.stubEnv('VITE_API_URL', '')
    try {
      server.use(http.get('http://localhost:8000/escolas', () => HttpResponse.json([{ id: 9 }])))
      await expect(api('/escolas')).resolves.toEqual([{ id: 9 }])
    } finally {
      vi.unstubAllEnvs()
    }
  })

  describe('session renewal', () => {
    const NOVO = { access_token: 'novo', refresh_token: 'refresh-2', expires_in: 900, token_type: 'bearer' }

    function login(expiresIn = 900) {
      saveSession({ access_token: 'velho', refresh_token: 'refresh-1', expires_in: expiresIn })
    }

    it('renews on 401 and repeats the request exactly once', async () => {
      login()
      const seen: string[] = []
      server.use(
        http.post('*/auth/refresh', async ({ request }) => {
          expect(await request.json()).toEqual({ refresh_token: 'refresh-1' })
          return HttpResponse.json(NOVO)
        }),
        http.get('*/escolas', ({ request }) => {
          const auth = request.headers.get('Authorization') ?? ''
          seen.push(auth)
          return auth === 'Bearer novo' ? HttpResponse.json([{ id: 1 }]) : new HttpResponse(null, { status: 401 })
        }),
      )

      await expect(api('/escolas')).resolves.toEqual([{ id: 1 }])

      expect(seen).toEqual(['Bearer velho', 'Bearer novo'])
      expect(getToken()).toBe('novo')
      expect(getRefreshToken()).toBe('refresh-2')
    })

    it('gives up after one retry when the new token is also refused', async () => {
      login()
      const spy = vi.fn()
      onUnauthorized(spy)
      let calls = 0
      server.use(
        http.post('*/auth/refresh', () => HttpResponse.json(NOVO)),
        http.get('*/escolas', () => {
          calls += 1
          return new HttpResponse(null, { status: 401 })
        }),
      )

      await expect(api('/escolas')).rejects.toMatchObject({ status: 401 })

      expect(calls).toBe(2)
      expect(spy).toHaveBeenCalledOnce()
    })

    it('clears the session and signs out when the refresh token is refused', async () => {
      login()
      const spy = vi.fn()
      onUnauthorized(spy)
      server.use(
        http.post('*/auth/refresh', () => HttpResponse.json({ detail: 'Sessão inválida' }, { status: 401 })),
        http.get('*/escolas', () => new HttpResponse(null, { status: 401 })),
      )

      await expect(api('/escolas')).rejects.toMatchObject({ status: 401 })

      expect(spy).toHaveBeenCalledOnce()
      expect(getToken()).toBeNull()
      expect(getRefreshToken()).toBeNull()
    })

    it('shares one renewal between simultaneous requests', async () => {
      login()
      let refreshCalls = 0
      server.use(
        http.post('*/auth/refresh', async () => {
          refreshCalls += 1
          await new Promise((resolve) => setTimeout(resolve, 20))
          return HttpResponse.json(NOVO)
        }),
        http.get('*/escolas', ({ request }) =>
          request.headers.get('Authorization') === 'Bearer novo'
            ? HttpResponse.json([])
            : new HttpResponse(null, { status: 401 }),
        ),
        http.get('*/paradas', ({ request }) =>
          request.headers.get('Authorization') === 'Bearer novo'
            ? HttpResponse.json([])
            : new HttpResponse(null, { status: 401 }),
        ),
      )

      await Promise.all([api('/escolas'), api('/paradas'), api('/escolas')])

      expect(refreshCalls).toBe(1)
    })

    it('renews before the access token expires, without waiting for a 401', async () => {
      login(10)
      const seen: string[] = []
      server.use(
        http.post('*/auth/refresh', () => HttpResponse.json(NOVO)),
        http.get('*/escolas', ({ request }) => {
          seen.push(request.headers.get('Authorization') ?? '')
          return HttpResponse.json([])
        }),
      )

      await api('/escolas')

      expect(seen).toEqual(['Bearer novo'])
    })

    it('does not renew when there is no refresh token', async () => {
      setToken('so-acesso')
      const spy = vi.fn()
      onUnauthorized(spy)
      let refreshCalls = 0
      server.use(
        http.post('*/auth/refresh', () => {
          refreshCalls += 1
          return HttpResponse.json(NOVO)
        }),
        http.get('*/escolas', () => new HttpResponse(null, { status: 401 })),
      )

      await expect(api('/escolas')).rejects.toMatchObject({ status: 401 })

      expect(refreshCalls).toBe(0)
      expect(spy).toHaveBeenCalledOnce()
    })

    it('keeps the session when the renewal fails with 429 or 5xx', async () => {
      login(10)
      server.use(
        http.post('*/auth/refresh', () => new HttpResponse(null, { status: 503 })),
        http.get('*/escolas', () => HttpResponse.json([])),
      )

      await api('/escolas')

      expect(getToken()).toBe('velho')
      expect(getRefreshToken()).toBe('refresh-1')
    })

    it('does not sign out on a 401 when the renewal itself is unavailable', async () => {
      login()
      const spy = vi.fn()
      onUnauthorized(spy)
      server.use(
        http.post('*/auth/refresh', () => new HttpResponse(null, { status: 503 })),
        http.get('*/escolas', () => new HttpResponse(null, { status: 401 })),
      )

      await expect(api('/escolas')).rejects.toMatchObject({ status: 0 })

      expect(spy).not.toHaveBeenCalled()
      expect(getRefreshToken()).toBe('refresh-1')
    })

    it('adopts the tokens another tab got by renewing the same refresh token', async () => {
      login()
      const outraAba = new BroadcastChannel('educamobile.sessao')
      outraAba.postMessage({ previous: 'refresh-1', tokens: NOVO })
      await vi.waitFor(() => expect(getRefreshToken()).toBe('refresh-2'))
      outraAba.postMessage({ previous: 'refresh-de-outra-conta', tokens: { ...NOVO, refresh_token: 'x' } })
      await new Promise((resolve) => setTimeout(resolve, 50))
      expect(getRefreshToken()).toBe('refresh-2')
      outraAba.close()
    })
  })
})
