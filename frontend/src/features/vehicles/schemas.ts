import { z } from 'zod'

const year = new Date().getFullYear()

export const vehicleSchema = z.object({
  placa: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}\d[A-Z0-9]\d{2}$/, 'Placa no formato ABC1D23 ou ABC1234'),
  modelo: z.string().trim().min(1, 'Informe o modelo'),
  ano: z.string().refine((value) => /^\d{4}$/.test(value) && Number(value) >= 1980 && Number(value) <= year + 1, 'Ano inválido'),
  capacidade: z.string().refine((value) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 100, 'Entre 1 e 100'),
  vistoria_valida_ate: z.string().min(1, 'Informe a validade da vistoria'),
  ativo: z.boolean(),
})

export type VehicleFormValues = z.input<typeof vehicleSchema>
