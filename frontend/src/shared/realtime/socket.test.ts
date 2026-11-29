import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRealtime, type ChannelState, type RealtimeMessage } from './socket'

class FakeSocket {
  static all: FakeSocket[] = []
  sent: Record<string, unknown>[] = []
  onopen: (() => void) | null = null
  onmessage: ((event: { data: string }) => void) | null = null
  onclose: (() => void) | null = null
  constructor(public url: string) {
    FakeSocket.all.push(this)
  }
  send(data: string) {
    this.sent.push(JSON.parse(data))
  }
  close() {
    this.onclose?.()
  }
  open() {
    this.onopen?.()
  }
  receive(data: Record<string, unknown>) {
    this.onmessage?.({ data: JSON.stringify(data) })
  }
}

async function flush() {
  await vi.advanceTimersByTimeAsync(0)
}

describe('realtime client', () => {
  let tokens: string[]
  let states: ChannelState[]
  let messages: RealtimeMessage[]

  beforeEach(() => {
    vi.useFakeTimers()
    FakeSocket.all = []
    tokens = ['tok-1', 'tok-2']
    states = []
    messages = []
  })

  afterEach(() => vi.useRealTimers())

  function make() {
    return createRealtime({
      url: 'ws://api.test/ws',
      socketFactory: (url) => new FakeSocket(url) as unknown as WebSocket,
      getFreshToken: async () => tokens.shift() ?? null,
    })
  }

  it('authenticates first, then subscribes', async () => {
    const rt = make()
    rt.subscribe('viagem:7', (m) => messages.push(m), (s) => states.push(s))
    await flush()
    const ws = FakeSocket.all[0]
    ws.open()
    await flush()
    expect(ws.sent[0]).toEqual({ tipo: 'auth', token: 'tok-1' })
    ws.receive({ tipo: 'autenticado', expira_em: 1 })
    expect(ws.sent[1]).toEqual({ tipo: 'inscrever', canal: 'viagem:7' })
    ws.receive({ tipo: 'inscrito', canal: 'viagem:7' })
    ws.receive({ canal: 'viagem:7', tipo: 'posicao', latitude: 1 })
    expect(states[states.length - 1]).toBe('live')
    expect(messages).toEqual([{ canal: 'viagem:7', tipo: 'posicao', latitude: 1 }])
  })

  it('marks a refused channel', async () => {
    const rt = make()
    rt.subscribe('viagem:7', () => {}, (s) => states.push(s))
    await flush()
    FakeSocket.all[0].open()
    await flush()
    FakeSocket.all[0].receive({ tipo: 'autenticado' })
    FakeSocket.all[0].receive({ tipo: 'recusado', canal: 'viagem:7' })
    expect(states[states.length - 1]).toBe('refused')
  })

  it('reconnects with a fresh token and subscribes again', async () => {
    const rt = make()
    rt.subscribe('frota', () => {}, () => {})
    await flush()
    FakeSocket.all[0].open()
    await flush()
    FakeSocket.all[0].receive({ tipo: 'autenticado' })
    FakeSocket.all[0].close()
    await vi.advanceTimersByTimeAsync(1000)
    const second = FakeSocket.all[1]
    second.open()
    await flush()
    expect(second.sent[0]).toEqual({ tipo: 'auth', token: 'tok-2' })
    second.receive({ tipo: 'autenticado' })
    expect(second.sent[1]).toEqual({ tipo: 'inscrever', canal: 'frota' })
  })

  it('cancels the channel and closes when the last listener leaves', async () => {
    const rt = make()
    const off = rt.subscribe('frota', () => {}, () => {})
    await flush()
    FakeSocket.all[0].open()
    await flush()
    FakeSocket.all[0].receive({ tipo: 'autenticado' })
    off()
    expect(FakeSocket.all[0].sent[FakeSocket.all[0].sent.length - 1]).toEqual({ tipo: 'cancelar', canal: 'frota' })
    await vi.advanceTimersByTimeAsync(5000)
    expect(FakeSocket.all).toHaveLength(1)
  })

  it('stops reconnecting and closes channels when the session is over', async () => {
    tokens = []
    const rt = make()
    rt.subscribe('frota', () => {}, (s) => states.push(s))
    await flush()
    FakeSocket.all[0].open()
    await flush()
    await vi.advanceTimersByTimeAsync(30000)
    expect(FakeSocket.all).toHaveLength(1)
    expect(states[states.length - 1]).toBe('closed')
  })

  it('does not subscribe again to an ended channel after reconnecting', async () => {
    const rt = make()
    rt.subscribe('viagem:7', () => {}, (s) => states.push(s))
    await flush()
    FakeSocket.all[0].open()
    await flush()
    FakeSocket.all[0].receive({ tipo: 'autenticado' })
    FakeSocket.all[0].receive({ tipo: 'canal_encerrado', canal: 'viagem:7' })
    FakeSocket.all[0].close()
    await vi.advanceTimersByTimeAsync(1000)
    expect(FakeSocket.all).toHaveLength(1)
    expect(states[states.length - 1]).toBe('closed')
  })
})
