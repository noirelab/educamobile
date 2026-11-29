import { api } from '@/shared/api/client'
import type { components } from '@/shared/api/schema'

type ConfiguracaoLer = components['schemas']['ConfiguracaoLer']

export function getSettings() {
  return api<ConfiguracaoLer[]>('/configuracao/alertas')
}

export function saveSettings(valores: Record<string, number>) {
  return api<ConfiguracaoLer[]>('/configuracao/alertas', { method: 'PUT', json: { valores } })
}
