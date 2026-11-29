import { api } from '@/shared/api/client'
import type { components } from '@/shared/api/schema'

type RegistroDeAuditoria = components['schemas']['RegistroDeAuditoria']

export function listAudit(p: { limit: number; offset: number }) {
  return api<RegistroDeAuditoria[]>('/auditoria', { query: p })
}
