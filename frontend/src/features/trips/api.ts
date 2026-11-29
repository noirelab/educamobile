import { api } from '@/shared/api/client'
import type { components } from '@/shared/api/schema'

type S = components['schemas']

export function listTrips(data: string) {
  return api<S['ViagemLer'][]>('/viagens', { query: { data, limit: 200 } })
}

export function generateTrips(data: string) {
  return api<S['ViagemLer'][]>('/viagens/gerar', { method: 'POST', json: { data } })
}

export function getTrip(id: number) {
  return api<S['ViagemLer']>(`/viagens/${id}`)
}

export function getTripList(id: number) {
  return api<S['ListaDaViagem']>(`/viagens/${id}/lista`)
}

export function getTripEvents(id: number) {
  return api<S['EventoLer'][]>(`/viagens/${id}/eventos`)
}

export function getTripPath(id: number) {
  return api<S['PontoDoPercurso'][]>(`/viagens/${id}/percurso`)
}

export function getTripLive(id: number) {
  return api<S['EstadoAoVivo']>(`/viagens/${id}/posicao`)
}

export function cancelTrip(id: number, motivo: string) {
  return api<S['CancelamentoResultado']>(`/viagens/${id}/cancelar`, { method: 'POST', json: { motivo } })
}

export function correctTrip(id: number, body: S['Correcao']) {
  return api<S['ViagemLer']>(`/viagens/${id}/correcoes`, { method: 'POST', json: body })
}

export function updateCrew(id: number, body: S['Escala']) {
  return api<S['ViagemLer']>(`/viagens/${id}/escala`, { method: 'PATCH', json: body })
}

export function listRouteNames() {
  return api<S['RotaLer'][]>('/rotas', { query: { limit: 200 } })
}

export function listVehicleOptions() {
  return api<S['VeiculosPagina']>('/veiculos', { query: { limit: 200 } })
}

export function listDriverOptions() {
  return api<S['MotoristasPagina']>('/motoristas', { query: { limit: 200, pode_dirigir: true } })
}
