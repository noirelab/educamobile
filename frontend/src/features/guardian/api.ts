import { api } from '@/shared/api/client'
import type { components } from '@/shared/api/schema'

type S = components['schemas']

export function acceptInvite(body: S['ConviteAceitar']) {
  return api<void>('/auth/convites/aceitar', { method: 'POST', json: body })
}

export function listChildren() {
  return api<S['FilhoResumo'][]>('/responsavel/filhos')
}

export function acceptConsent(id: number, versao_termo: string) {
  return api<unknown>(`/responsavel/filhos/${id}/consentimento`, { method: 'POST', json: { versao_termo } })
}

export function getChild(id: number) {
  return api<S['FilhoDetalhe']>(`/responsavel/filhos/${id}`)
}

export function getChildToday(id: number) {
  return api<S['FilhoHoje']>(`/responsavel/filhos/${id}/hoje`)
}

export function listAbsences() {
  return api<S['AusenciaLer'][]>('/ausencias')
}

export function createAbsence(body: S['AusenciaCriar']) {
  return api<S['AusenciaLer']>('/ausencias', { method: 'POST', json: body })
}

export function deleteAbsence(id: number) {
  return api<void>(`/ausencias/${id}`, { method: 'DELETE' })
}

export function listNotifications() {
  return api<S['NotificacaoLer'][]>('/notificacoes', { query: { limit: 50 } })
}

export function markRead(id: number) {
  return api<void>(`/notificacoes/${id}/lida`, { method: 'POST' })
}
