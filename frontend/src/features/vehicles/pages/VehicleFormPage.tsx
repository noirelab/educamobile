import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ApiError } from '@/shared/api/errors'
import type { components } from '@/shared/api/schema'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/Field'
import { FloatingField } from '@/shared/ui/FloatingField'
import { PageHeader } from '@/shared/ui/PageHeader'
import { PageState } from '@/shared/ui/PageState'
import { Panel } from '@/shared/ui/Panel'
import { notifyError, notifySuccess } from '@/shared/ui/toast'
import { useSaveVehicle, useVehicle } from '../hooks'
import { vehicleSchema, type VehicleFormValues } from '../schemas'

type VeiculoLer = components['schemas']['VeiculoLer']

const FIELDS = ['placa', 'modelo', 'ano', 'capacidade', 'vistoria_valida_ate'] as const

function VehicleForm({ vehicle }: { vehicle?: VeiculoLer }) {
  const navigate = useNavigate()
  const save = useSaveVehicle(vehicle?.id)
  const { register, handleSubmit, setError, formState } = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleSchema),
    defaultValues: {
      placa: vehicle?.placa ?? '',
      modelo: vehicle?.modelo ?? '',
      ano: vehicle ? String(vehicle.ano) : '',
      capacidade: vehicle ? String(vehicle.capacidade) : '',
      vistoria_valida_ate: vehicle?.vistoria_valida_ate ?? '',
      ativo: vehicle?.ativo ?? true,
    },
  })
  const errors = formState.errors

  async function onSubmit(values: VehicleFormValues) {
    try {
      const saved = await save.mutateAsync({
        placa: values.placa.trim().toUpperCase(),
        modelo: values.modelo.trim(),
        ano: Number(values.ano),
        capacidade: Number(values.capacidade),
        vistoria_valida_ate: values.vistoria_valida_ate,
        ativo: values.ativo,
      })
      notifySuccess('Veículo salvo')
      navigate(`/vehicles/${saved.id}`)
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) {
        setError('placa', { message: 'Placa já cadastrada' })
        return
      }
      if (e instanceof ApiError) {
        const entries = Object.entries(e.fieldErrors).filter(([field]) => (FIELDS as readonly string[]).includes(field))
        entries.forEach(([field, message]) => setError(field as (typeof FIELDS)[number], { message }))
        if (entries.length > 0) return
      }
      notifyError(e)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={vehicle ? 'Editar veículo' : 'Novo veículo'} description="Dados do veículo e da vistoria" />
      <Panel dense className="max-w-[720px] p-6 lg:p-6">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-x-4 sm:grid-cols-2">
          <FloatingField label="Placa" error={errors.placa?.message} {...register('placa')} />
          <FloatingField label="Modelo" error={errors.modelo?.message} {...register('modelo')} />
          <FloatingField label="Ano" inputMode="numeric" error={errors.ano?.message} {...register('ano')} />
          <FloatingField label="Capacidade" inputMode="numeric" error={errors.capacidade?.message} {...register('capacidade')} />
          <Field label="Vistoria válida até" error={errors.vistoria_valida_ate?.message}>
            <input type="date" {...register('vistoria_valida_ate')} />
          </Field>
          <label className="flex items-center gap-2 self-center text-body text-ink">
            <input type="checkbox" className="h-5 w-5 accent-[var(--accent)]" {...register('ativo')} />
            Veículo ativo
          </label>
          <div className="flex justify-end gap-2 pt-6 sm:col-span-2">
            <Button variant="ghost" asChild>
              <Link to={vehicle ? `/vehicles/${vehicle.id}` : '/vehicles'}>Cancelar</Link>
            </Button>
            <Button type="submit" disabled={save.isPending}>
              Salvar
            </Button>
          </div>
        </form>
      </Panel>
    </div>
  )
}

function EditVehicle({ id }: { id: number }) {
  const query = useVehicle(id)
  if (query.isPending) return <PageState status="loading" />
  if (query.isError) return <PageState status="error" error={query.error} onRetry={() => void query.refetch()} />
  return <VehicleForm vehicle={query.data} />
}

export function VehicleFormPage() {
  const { id } = useParams()
  return id === undefined ? <VehicleForm /> : <EditVehicle id={Number(id)} />
}
