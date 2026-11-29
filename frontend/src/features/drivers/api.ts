import { api } from '@/shared/api/client'
import type { components } from '@/shared/api/schema'

type MotoristasPagina = components['schemas']['MotoristasPagina']
type MotoristaDetalhe = components['schemas']['MotoristaDetalhe']
type MotoristaCriar = components['schemas']['MotoristaCriar']
type MotoristaAtualizar = components['schemas']['MotoristaAtualizar']
type DocumentoVencendo = components['schemas']['DocumentoVencendo']
type UsuariosPagina = components['schemas']['UsuariosPagina']

export function listDrivers(p: { limit: number; offset: number }) {
  return api<MotoristasPagina>('/motoristas', { query: p })
}

export function listExpiring() {
  return api<DocumentoVencendo[]>('/motoristas/vencendo')
}

export function getDriver(id: number) {
  return api<MotoristaDetalhe>(`/motoristas/${id}`)
}

export function createDriver(body: MotoristaCriar) {
  return api<MotoristaDetalhe>('/motoristas', { method: 'POST', json: body })
}

export function updateDriver(id: number, body: MotoristaAtualizar) {
  return api<MotoristaDetalhe>(`/motoristas/${id}`, { method: 'PUT', json: body })
}

export function deleteDriver(id: number) {
  return api<void>(`/motoristas/${id}`, { method: 'DELETE' })
}

export function listDriverUsers() {
  return api<UsuariosPagina>('/usuarios', { query: { perfil: 'motorista', ativo: true, limit: 200 } })
}
