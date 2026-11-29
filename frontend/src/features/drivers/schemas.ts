import { z } from 'zod'

export const CATEGORIES = ['D', 'E', 'AD', 'AE'] as const

export const driverSchema = z.object({
  usuario_id: z.string().min(1, 'Escolha o usuário'),
  cnh: z.string().trim().regex(/^\d{11}$/, 'A CNH tem 11 dígitos'),
  categoria_cnh: z.enum(CATEGORIES, { message: 'Escolha a categoria' }),
  cnh_valida_ate: z.string().min(1, 'Informe a validade da CNH'),
  curso_transporte_escolar_ate: z.string().min(1, 'Informe a validade do curso'),
})

export type DriverFormValues = z.input<typeof driverSchema>

export const DOCUMENT_LABEL: Record<'cnh' | 'curso_transporte_escolar', string> = {
  cnh: 'CNH',
  curso_transporte_escolar: 'Curso',
}
