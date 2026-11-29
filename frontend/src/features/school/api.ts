import { api } from '@/shared/api/client'
import type { components } from '@/shared/api/schema'

type S = components['schemas']

export function listArrivals() {
  return api<S['ChegadaDaViagem'][]>('/escola/chegadas')
}

export function confirmReceipt(tripId: number, estudante_ids: number[]) {
  return api<S['RecebimentoResultado']>(`/viagens/${tripId}/recebimentos`, { method: 'POST', json: { estudante_ids } })
}
