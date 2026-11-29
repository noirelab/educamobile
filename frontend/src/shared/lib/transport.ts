import type { components } from '@/shared/api/schema'

type StatusViagem = components['schemas']['StatusViagem']
type StatusAluno = components['schemas']['StatusAluno']
type Sentido = components['schemas']['Sentido']

type Tone = 'default' | 'success' | 'warning' | 'muted' | 'destructive'

export const TRIP_STATUS: Record<StatusViagem, { label: string; tone: Tone }> = {
  agendada: { label: 'Agendada', tone: 'muted' },
  em_andamento: { label: 'Em andamento', tone: 'default' },
  concluida: { label: 'Concluída', tone: 'success' },
  cancelada: { label: 'Cancelada', tone: 'destructive' },
}

export const STUDENT_STATUS: Record<StatusAluno, { label: string; tone: Tone }> = {
  aguardando: { label: 'Aguardando', tone: 'muted' },
  embarcou: { label: 'Embarcou', tone: 'default' },
  desembarcou: { label: 'Desceu', tone: 'success' },
  nao_embarcou: { label: 'Não embarcou', tone: 'warning' },
  ausencia_avisada: { label: 'Ausência avisada', tone: 'muted' },
}

export const DIRECTION_LABEL: Record<Sentido, string> = { ida: 'Ida', volta: 'Volta' }

export function newEventId(): string {
  return crypto.randomUUID()
}
