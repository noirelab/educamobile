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
import { useDriver, useDriverUsers, useSaveDriver } from '../hooks'
import { CATEGORIES, driverSchema, type DriverFormValues } from '../schemas'

type MotoristaDetalhe = components['schemas']['MotoristaDetalhe']

const FIELDS = ['usuario_id', 'cnh', 'categoria_cnh', 'cnh_valida_ate', 'curso_transporte_escolar_ate'] as const

function DriverForm({ driver }: { driver?: MotoristaDetalhe }) {
  const navigate = useNavigate()
  const users = useDriverUsers(driver === undefined)
  const save = useSaveDriver(driver?.usuario_id)
  const { register, handleSubmit, setError, formState } = useForm<DriverFormValues>({
    resolver: zodResolver(driverSchema),
    defaultValues: {
      usuario_id: driver ? String(driver.usuario_id) : '',
      cnh: driver?.cnh ?? '',
      categoria_cnh: (driver?.categoria_cnh as DriverFormValues['categoria_cnh'] | undefined) ?? 'D',
      cnh_valida_ate: driver?.cnh_valida_ate ?? '',
      curso_transporte_escolar_ate: driver?.curso_transporte_escolar_ate ?? '',
    },
  })
  const errors = formState.errors

  async function onSubmit(values: DriverFormValues) {
    try {
      const saved = await save.mutateAsync({
        usuario_id: Number(values.usuario_id),
        cnh: values.cnh.trim(),
        categoria_cnh: values.categoria_cnh,
        cnh_valida_ate: values.cnh_valida_ate,
        curso_transporte_escolar_ate: values.curso_transporte_escolar_ate,
      })
      notifySuccess('Motorista salvo')
      navigate(`/drivers/${saved.usuario_id}`)
    } catch (e) {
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
      <PageHeader
        title={driver ? `Editar ${driver.nome}` : 'Novo motorista'}
        description="Crie antes o usuário com perfil motorista em Usuários"
      />
      <Panel dense className="max-w-[720px] p-6 lg:p-6">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-x-4 sm:grid-cols-2">
          {!driver && (
            <div className="sm:col-span-2">
              <Field label="Usuário" error={errors.usuario_id?.message}>
                <select {...register('usuario_id')}>
                  <option value="">Escolha o usuário motorista</option>
                  {(users.data?.itens ?? []).map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.nome}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
          )}
          <FloatingField label="Número da CNH" inputMode="numeric" error={errors.cnh?.message} {...register('cnh')} />
          <Field label="Categoria" error={errors.categoria_cnh?.message}>
            <select {...register('categoria_cnh')}>
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </Field>
          <Field label="CNH válida até" error={errors.cnh_valida_ate?.message}>
            <input type="date" {...register('cnh_valida_ate')} />
          </Field>
          <Field label="Curso de transporte escolar até" error={errors.curso_transporte_escolar_ate?.message}>
            <input type="date" {...register('curso_transporte_escolar_ate')} />
          </Field>
          <div className="flex justify-end gap-2 pt-6 sm:col-span-2">
            <Button variant="ghost" asChild>
              <Link to={driver ? `/drivers/${driver.usuario_id}` : '/drivers'}>Cancelar</Link>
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

function EditDriver({ id }: { id: number }) {
  const query = useDriver(id)
  if (query.isPending) return <PageState status="loading" />
  if (query.isError) return <PageState status="error" error={query.error} onRetry={() => void query.refetch()} />
  return <DriverForm driver={query.data} />
}

export function DriverFormPage() {
  const { id } = useParams()
  return id === undefined ? <DriverForm /> : <EditDriver id={Number(id)} />
}
