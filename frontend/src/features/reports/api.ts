import { apiDownload } from '@/shared/api/client'

export type ReportKind = 'viagens' | 'pontualidade' | 'ausencias' | 'ocorrencias'

export function downloadReport(kind: ReportKind, de: string, ate: string) {
  return apiDownload(`/relatorios/${kind}`, { de, ate, formato: 'csv' })
}
