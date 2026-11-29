import { z } from 'zod'

export const cancelSchema = z.object({ motivo: z.string().trim().min(1, 'Informe o motivo').max(500, 'No máximo 500 caracteres') })

export const correctionSchema = z.object({
  estudante_id: z.string().min(1, 'Escolha o estudante'),
  status: z.enum(['aguardando', 'embarcou', 'desembarcou', 'nao_embarcou', 'ausencia_avisada']),
  motivo: z.string().trim().min(1, 'Informe o motivo').max(500, 'No máximo 500 caracteres'),
})

export type CancelValues = z.infer<typeof cancelSchema>
export type CorrectionValues = z.infer<typeof correctionSchema>
