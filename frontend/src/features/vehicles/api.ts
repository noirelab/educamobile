import { api } from '@/shared/api/client'
import type { components } from '@/shared/api/schema'

type VeiculoLer = components['schemas']['VeiculoLer']
type VeiculoCriar = components['schemas']['VeiculoCriar']
type VeiculosPagina = components['schemas']['VeiculosPagina']
type TokenRastreador = components['schemas']['TokenRastreador']

export function listVehicles(p: { limit: number; offset: number }) {
  return api<VeiculosPagina>('/veiculos', { query: p })
}

export function getVehicle(id: number) {
  return api<VeiculoLer>(`/veiculos/${id}`)
}

export function saveVehicle(id: number | undefined, body: VeiculoCriar) {
  return id === undefined
    ? api<VeiculoLer>('/veiculos', { method: 'POST', json: body })
    : api<VeiculoLer>(`/veiculos/${id}`, { method: 'PUT', json: body })
}

export function deleteVehicle(id: number) {
  return api<void>(`/veiculos/${id}`, { method: 'DELETE' })
}

export function createTrackerToken(id: number) {
  return api<TokenRastreador>(`/veiculos/${id}/token-rastreador`, { method: 'POST' })
}

export function revokeTrackerToken(id: number) {
  return api<void>(`/veiculos/${id}/token-rastreador`, { method: 'DELETE' })
}
