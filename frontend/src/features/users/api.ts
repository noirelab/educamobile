import { api } from '@/shared/api/client'
import type { components } from '@/shared/api/schema'

type UsuarioCriar = components['schemas']['UsuarioCriar']
type UsuarioLer = components['schemas']['UsuarioLer']

export function createUser(body: UsuarioCriar): Promise<UsuarioLer> {
  return api<UsuarioLer>('/usuarios', { method: 'POST', json: body })
}

export function getMe(): Promise<UsuarioLer> {
  return api<UsuarioLer>('/auth/me')
}

export function changePassword(body: { senha_atual: string; senha_nova: string }): Promise<void> {
  return api<void>('/auth/senha', { method: 'PUT', json: body })
}

type UsuariosPagina = components['schemas']['UsuariosPagina']
type SessaoLer = components['schemas']['SessaoLer']
type EscolaLer = components['schemas']['EscolaLer']

export function listUsers(p: { limit: number; offset: number; perfil?: string }) {
  return api<UsuariosPagina>('/usuarios', { query: { limit: p.limit, offset: p.offset, perfil: p.perfil || undefined } })
}

export function setUserActive(id: number, active: boolean) {
  return api<UsuarioLer>(`/usuarios/${id}/${active ? 'reativar' : 'desativar'}`, { method: 'POST' })
}

export function listSessions() {
  return api<SessaoLer[]>('/auth/sessoes')
}

export function revokeSession(id: number) {
  return api<void>(`/auth/sessoes/${id}`, { method: 'DELETE' })
}

export function listSchoolOptions() {
  return api<EscolaLer[]>('/escolas', { query: { limit: 200 } })
}
