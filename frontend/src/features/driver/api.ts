import { api } from '@/shared/api/client'
import type { components } from '@/shared/api/schema'

type S = components['schemas']

export function listTodayTrips() {
  return api<S['ViagemLer'][]>('/motorista/viagens-hoje')
}

export function getMyLicense() {
  return api<S['Habilitacao']>('/motorista/eu/habilitacao')
}

export function getRunList(id: number) {
  return api<S['ListaDaViagem']>(`/viagens/${id}/lista`)
}

export function startTrip(id: number) {
  return api<S['ViagemLer']>(`/viagens/${id}/iniciar`, { method: 'POST' })
}

export function sendEvent(id: number, evento: S['EventoEntrada']) {
  return api<S['ResultadoDoEvento'][]>(`/viagens/${id}/eventos`, { method: 'POST', json: { eventos: [evento] } })
}

export function concludeTrip(id: number) {
  return api<S['ConclusaoResultado']>(`/viagens/${id}/concluir`, { method: 'POST' })
}

export function raiseEmergency(id: number, observacao: string | null) {
  return api<S['EmergenciaResultado']>(`/viagens/${id}/emergencia`, { method: 'POST', json: { observacao } })
}
