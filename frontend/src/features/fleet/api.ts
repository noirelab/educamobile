import { api } from '@/shared/api/client'
import type { components } from '@/shared/api/schema'

type S = components['schemas']

export function getFleet() {
  return api<S['ItemDaFrota'][]>('/painel/frota')
}

export function listOpenAlerts() {
  return api<S['AlertaLer'][]>('/alertas', { query: { abertos: true, limit: 20 } })
}
