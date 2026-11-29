import { api } from '@/shared/api/client'
import type { components } from '@/shared/api/schema'

type AlertaLer = components['schemas']['AlertaLer']

export function listAlerts(openOnly: boolean, severidade: string) {
  return api<AlertaLer[]>('/alertas', { query: { abertos: openOnly, severidade: severidade || undefined, limit: 200 } })
}

export function actOnAlert(id: number, action: 'reconhecer' | 'resolver') {
  return api<AlertaLer>(`/alertas/${id}/${action}`, { method: 'POST' })
}
