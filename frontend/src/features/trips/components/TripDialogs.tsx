import { useState, type ReactNode } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import type { components } from '@/shared/api/schema'
import { errorMessage } from '@/shared/api/errors'
import { STUDENT_STATUS } from '@/shared/lib/transport'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { Field } from '@/shared/ui/Field'
import { FloatingField } from '@/shared/ui/FloatingField'
import { notifySuccess } from '@/shared/ui/toast'
import { useCancelTrip, useCorrectTrip, useCrewOptions, useUpdateCrew } from '../hooks'
import { cancelSchema, correctionSchema, type CancelValues, type CorrectionValues } from '../schemas'

type S = components['schemas']

type ShellProps = {
  trigger: ReactNode
  title: string
  description: string
  open: boolean
  onOpenChange: (open: boolean) => void
  error: string | null
  children: ReactNode
}

function DialogShell({ trigger, title, description, open, onOpenChange, error, children }: ShellProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {error && (
          <p role="alert" className="text-caption text-danger">
            {error}
          </p>
        )}
        {children}
      </DialogContent>
    </Dialog>
  )
}

export function CancelTripDialog({ tripId }: { tripId: number }) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const cancel = useCancelTrip(tripId)
  const { register, handleSubmit, reset, formState } = useForm<CancelValues>({
    resolver: zodResolver(cancelSchema),
    defaultValues: { motivo: '' },
  })

  async function onSubmit(values: CancelValues) {
    setError(null)
    try {
      const result = await cancel.mutateAsync(values.motivo)
      notifySuccess(`Viagem cancelada. ${result.responsaveis_avisados} famílias avisadas`)
      setOpen(false)
      reset()
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <DialogShell
      trigger={<Button variant="danger-outline">Cancelar viagem</Button>}
      title="Cancelar viagem"
      description="As famílias das crianças da viagem são avisadas."
      open={open}
      onOpenChange={setOpen}
      error={error}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <FloatingField label="Motivo" error={formState.errors.motivo?.message} {...register('motivo')} />
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
            Voltar
          </Button>
          <Button type="submit" variant="destructive" disabled={cancel.isPending}>
            Confirmar cancelamento
          </Button>
        </DialogFooter>
      </form>
    </DialogShell>
  )
}

export function CorrectionDialog({ tripId, students }: { tripId: number; students: S['ItemDaLista'][] }) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const correct = useCorrectTrip(tripId)
  const { register, handleSubmit, reset, formState } = useForm<CorrectionValues>({
    resolver: zodResolver(correctionSchema),
    defaultValues: { estudante_id: '', status: 'desembarcou', motivo: '' },
  })

  async function onSubmit(values: CorrectionValues) {
    setError(null)
    try {
      await correct.mutateAsync({ estudante_id: Number(values.estudante_id), status: values.status, motivo: values.motivo })
      notifySuccess('Correção registrada')
      setOpen(false)
      reset()
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <DialogShell
      trigger={<Button variant="secondary">Registrar correção</Button>}
      title="Registrar correção"
      description="Corrige a situação de uma criança. Fica na auditoria com o seu nome."
      open={open}
      onOpenChange={setOpen}
      error={error}
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <Field label="Estudante" error={formState.errors.estudante_id?.message}>
          <select {...register('estudante_id')}>
            <option value="">Escolha</option>
            {students.map((student) => (
              <option key={student.estudante_id} value={student.estudante_id}>
                {student.nome}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Situação correta">
          <select {...register('status')}>
            {Object.entries(STUDENT_STATUS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <FloatingField label="Motivo" error={formState.errors.motivo?.message} {...register('motivo')} />
        <DialogFooter>
          <Button type="submit" disabled={correct.isPending}>
            Registrar
          </Button>
        </DialogFooter>
      </form>
    </DialogShell>
  )
}

export function CrewDialog({ trip }: { trip: S['ViagemLer'] }) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [vehicle, setVehicle] = useState(String(trip.veiculo_id ?? ''))
  const [driver, setDriver] = useState(String(trip.motorista_id ?? ''))
  const { vehicles, drivers } = useCrewOptions(open)
  const update = useUpdateCrew(trip.id)

  async function save() {
    setError(null)
    try {
      await update.mutateAsync({
        veiculo_id: vehicle === '' ? null : Number(vehicle),
        motorista_id: driver === '' ? null : Number(driver),
      })
      notifySuccess('Escala atualizada')
      setOpen(false)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <DialogShell
      trigger={<Button variant="secondary">Trocar escala</Button>}
      title="Trocar escala"
      description="Vale só para esta viagem."
      open={open}
      onOpenChange={setOpen}
      error={error}
    >
      <Field label="Veículo">
        <select value={vehicle} onChange={(event) => setVehicle(event.target.value)}>
          <option value="">Sem veículo</option>
          {(vehicles.data?.itens ?? []).map((item) => (
            <option key={item.id} value={item.id}>
              {item.placa}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Motorista">
        <select value={driver} onChange={(event) => setDriver(event.target.value)}>
          <option value="">Sem motorista</option>
          {(drivers.data?.itens ?? []).map((item) => (
            <option key={item.usuario_id} value={item.usuario_id}>
              {item.nome}
            </option>
          ))}
        </select>
      </Field>
      <DialogFooter>
        <Button onClick={() => void save()} disabled={update.isPending}>
          Salvar
        </Button>
      </DialogFooter>
    </DialogShell>
  )
}
