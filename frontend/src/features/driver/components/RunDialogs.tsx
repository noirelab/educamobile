import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError, errorMessage } from '@/shared/api/errors'
import { newEventId } from '@/shared/lib/transport'
import { Button } from '@/shared/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { notifySuccess } from '@/shared/ui/toast'
import { useConclude, useEmergency, useSendEvent } from '../hooks'

export function ConcludeDialog({ tripId }: { tripId: number }) {
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [checked, setChecked] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<string[]>([])
  const emptyId = useRef<string | null>(null)
  const send = useSendEvent(tripId)
  const conclude = useConclude(tripId)
  const busy = send.isPending || conclude.isPending

  async function handleConclude() {
    setError(null)
    setPending([])
    try {
      emptyId.current ??= newEventId()
      const result = await send.mutateAsync({ id: emptyId.current, tipo: 'onibus_vazio' })
      emptyId.current = null
      if (result?.resultado === 'rejeitado') {
        setError(result.motivo ?? 'Confirmação recusada')
        return
      }
      await conclude.mutateAsync(undefined)
      notifySuccess('Viagem concluída')
      navigate('/driver')
    } catch (e) {
      setError(errorMessage(e))
      if (e instanceof ApiError && Array.isArray(e.extra.pendencias)) setPending(e.extra.pendencias as string[])
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        setChecked(false)
        setError(null)
        setPending([])
      }}
    >
      <DialogTrigger asChild>
        <Button className="h-14 w-full text-[17px]">Concluir viagem</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Concluir viagem</DialogTitle>
          <DialogDescription>Percorra o ônibus até o fundo antes de confirmar.</DialogDescription>
        </DialogHeader>
        <label className="flex min-h-[44px] items-center gap-3 text-body font-semibold text-ink">
          <input
            type="checkbox"
            className="h-6 w-6 accent-[var(--accent)]"
            checked={checked}
            onChange={(event) => setChecked(event.target.checked)}
          />
          Conferi: ônibus vazio
        </label>
        {error && (
          <div role="alert" className="rounded-[14px] bg-[rgba(220,38,38,0.1)] p-3 text-body text-danger">
            <p className="font-semibold">{error}</p>
            {pending.length > 0 && (
              <ul className="mt-1 list-disc pl-5">
                {pending.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            )}
          </div>
        )}
        <DialogFooter>
          <Button disabled={!checked || busy} onClick={() => void handleConclude()}>
            Concluir
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function EmergencyDialog({ tripId }: { tripId: number }) {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const emergency = useEmergency(tripId)

  async function handleConfirm() {
    setError(null)
    try {
      const result = await emergency.mutateAsync(note.trim() === '' ? null : note.trim())
      notifySuccess(`Emergência enviada. ${result.gestores_avisados} gestores avisados`)
      setOpen(false)
      setNote('')
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="destructive">Emergência</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Acionar emergência</DialogTitle>
          <DialogDescription>A gestão é avisada na hora e as famílias de quem está no trajeto também.</DialogDescription>
        </DialogHeader>
        <label className="flex flex-col gap-1 text-label text-ink-muted">
          O que aconteceu (opcional)
          <textarea
            value={note}
            maxLength={300}
            onChange={(event) => setNote(event.target.value)}
            className="min-h-[88px] rounded-[14px] border border-line bg-surface p-3 text-body text-ink"
          />
        </label>
        {error && (
          <p role="alert" className="text-caption text-danger">
            {error}
          </p>
        )}
        <DialogFooter>
          <Button variant="destructive" disabled={emergency.isPending} onClick={() => void handleConfirm()}>
            Acionar emergência
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
