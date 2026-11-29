import { z } from 'zod'

export const TERM_VERSION = '2026-11'

export const inviteSchema = z
  .object({
    codigo: z.string().trim().min(1, 'Informe o código'),
    senha: z.string().min(10, 'Mínimo de 10 caracteres').max(128, 'Máximo de 128 caracteres'),
    confirmar: z.string(),
  })
  .superRefine((values, ctx) => {
    if (values.senha !== values.confirmar) {
      ctx.addIssue({ code: 'custom', path: ['confirmar'], message: 'As senhas não conferem' })
    }
  })

export type InviteValues = z.infer<typeof inviteSchema>
