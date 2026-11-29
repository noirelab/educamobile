import { z } from 'zod'
import { todayLocal } from '@/shared/lib/format'

export const TURNOS = ['manha', 'tarde', 'integral'] as const
export const TURNO_LABEL: Record<(typeof TURNOS)[number], string> = {
  manha: 'Manhã',
  tarde: 'Tarde',
  integral: 'Integral',
}

export const studentSchema = z.object({
  nome: z.string().trim().min(1, 'Informe o nome'),
  data_nascimento: z
    .string()
    .min(1, 'Informe a data de nascimento')
    .refine((value) => value < todayLocal(), 'A data de nascimento deve estar no passado'),
  escola_id: z.string().min(1, 'Informe a escola'),
  turno: z.enum(TURNOS, { message: 'Informe o turno' }),
  parada_id: z.string(),
  observacoes_cuidado: z.string().trim().max(1000, 'No máximo 1000 caracteres'),
  contato_emergencia_nome: z.string().trim().max(120, 'No máximo 120 caracteres'),
  contato_emergencia_telefone: z.string().trim().max(20, 'No máximo 20 caracteres'),
  contato_emergencia_parentesco: z.string().trim().max(40, 'No máximo 40 caracteres'),
}).superRefine((values, ctx) => {
  const hasName = values.contato_emergencia_nome !== ''
  const hasPhone = values.contato_emergencia_telefone !== ''
  if (hasName !== hasPhone) {
    ctx.addIssue({
      code: 'custom',
      path: [hasName ? 'contato_emergencia_telefone' : 'contato_emergencia_nome'],
      message: 'Informe nome e telefone juntos',
    })
  }
})

export type StudentFormValues = z.infer<typeof studentSchema>

export const inviteSchema = z.object({
  nome: z.string().trim().min(1, 'Informe o nome'),
  email: z.string().trim().email('E-mail inválido'),
  parentesco: z.string().trim().min(1, 'Informe o parentesco').max(40, 'No máximo 40 caracteres'),
  principal: z.boolean(),
})

export type InviteFormValues = z.infer<typeof inviteSchema>
