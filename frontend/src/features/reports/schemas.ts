import type { ReportKind } from './api'

export const REPORTS: { kind: ReportKind; title: string; description: string }[] = [
  { kind: 'viagens', title: 'Viagens', description: 'Viagens do período com embarques e desembarques' },
  { kind: 'pontualidade', title: 'Pontualidade', description: 'Atraso por parada e por rota' },
  { kind: 'ausencias', title: 'Ausências', description: 'Ausências avisadas e faltas no embarque' },
  { kind: 'ocorrencias', title: 'Ocorrências', description: 'Alertas e emergências do período' },
]
