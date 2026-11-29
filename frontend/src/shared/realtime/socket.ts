import { api } from '@/shared/api/client'
import { getToken } from '@/shared/auth/session'

export type ChannelState = 'connecting' | 'live' | 'refused' | 'closed'

export type RealtimeMessage = { canal: string; tipo: string; [key: string]: unknown }

type Listener = { onMessage: (message: RealtimeMessage) => void; onState: (state: ChannelState) => void }

type Options = {
  url: string
  socketFactory?: (url: string) => WebSocket
  getFreshToken?: () => Promise<string | null>
}

const BACKOFF_MS = [1000, 2000, 5000, 10000]

async function defaultFreshToken(): Promise<string | null> {
  await api('/auth/me').catch(() => undefined)
  return getToken()
}

export function createRealtime({ url, socketFactory = (u) => new WebSocket(u), getFreshToken = defaultFreshToken }: Options) {
  const channels = new Map<string, Set<Listener>>()
  const states = new Map<string, ChannelState>()
  const ended = new Set<string>()
  let socket: WebSocket | null = null
  let authenticated = false
  let attempt = 0
  let retryTimer: ReturnType<typeof setTimeout> | null = null
  let sessionOver = false

  function setState(canal: string, state: ChannelState) {
    states.set(canal, state)
    channels.get(canal)?.forEach((listener) => listener.onState(state))
  }

  function send(data: Record<string, unknown>) {
    socket?.send(JSON.stringify(data))
  }

  function handle(data: Record<string, unknown>) {
    const canal = typeof data.canal === 'string' ? data.canal : ''
    switch (data.tipo) {
      case 'autenticado':
        authenticated = true
        attempt = 0
        channels.forEach((_, name) => {
          if (!ended.has(name)) send({ tipo: 'inscrever', canal: name })
        })
        return
      case 'inscrito':
        setState(canal, 'live')
        return
      case 'recusado':
        setState(canal, 'refused')
        return
      case 'canal_encerrado':
        ended.add(canal)
        setState(canal, 'closed')
        return
      case 'cancelado':
      case 'erro':
        return
    }
    if (canal) channels.get(canal)?.forEach((listener) => listener.onMessage(data as RealtimeMessage))
  }

  async function connect() {
    retryTimer = null
    if (socket || channels.size === 0) return
    const ws = socketFactory(url)
    socket = ws
    authenticated = false
    ws.onopen = async () => {
      const token = await getFreshToken()
      if (socket !== ws) return
      if (!token) {
        sessionOver = true
        socket = null
        channels.forEach((_, name) => setState(name, 'closed'))
        ws.close()
        return
      }
      ws.send(JSON.stringify({ tipo: 'auth', token }))
    }
    ws.onmessage = (event: MessageEvent<string> | { data: string }) => {
      try {
        handle(JSON.parse(event.data))
      } catch {
        return
      }
    }
    ws.onclose = () => {
      if (socket !== ws) return
      socket = null
      authenticated = false
      channels.forEach((_, name) => {
        if (states.get(name) !== 'refused' && !ended.has(name)) setState(name, 'connecting')
      })
      if ([...channels.keys()].every((name) => ended.has(name))) return
      const delay = BACKOFF_MS[Math.min(attempt, BACKOFF_MS.length - 1)]
      attempt += 1
      retryTimer = setTimeout(connect, delay)
    }
  }

  function subscribe(canal: string, onMessage: Listener['onMessage'], onState: Listener['onState']) {
    const listener = { onMessage, onState }
    const existing = channels.get(canal)
    if (existing) {
      existing.add(listener)
      onState(states.get(canal) ?? 'connecting')
    } else {
      channels.set(canal, new Set([listener]))
      setState(canal, 'connecting')
      if (authenticated) send({ tipo: 'inscrever', canal })
    }
    if (sessionOver && getToken()) sessionOver = false
    if (sessionOver) onState('closed')
    else if (!socket && !retryTimer) void connect()

    return () => {
      const set = channels.get(canal)
      if (!set) return
      set.delete(listener)
      if (set.size > 0) return
      channels.delete(canal)
      states.delete(canal)
      ended.delete(canal)
      if (authenticated) send({ tipo: 'cancelar', canal })
      if (channels.size === 0) {
        if (retryTimer) clearTimeout(retryTimer)
        retryTimer = null
        const ws = socket
        socket = null
        ws?.close()
      }
    }
  }

  return { subscribe }
}

function wsUrl(): string {
  const explicit = import.meta.env.VITE_WS_URL
  if (explicit) return explicit
  const base = import.meta.env.VITE_API_URL || 'http://localhost:8000'
  return `${base.replace(/^http/, 'ws')}/ws`
}

let shared: ReturnType<typeof createRealtime> | null = null

export function realtime() {
  shared ??= createRealtime({ url: wsUrl() })
  return shared
}
