import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import { formatDate, todayLocal } from '@/shared/lib/format'
import { DIRECTION_LABEL } from '@/shared/lib/transport'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/Field'
import { Surface } from '@/shared/ui/Surface'
import { notifyError, notifySuccess } from '@/shared/ui/toast'
import { useAbsenceMutations, useAbsences } from '../hooks'

export function AbsenceForm({ childId }: { childId: number }) {
  const [date, setDate] = useState(todayLocal())
  const [direction, setDirection] = useState<'' | 'ida' | 'volta'>('')
  const absences = useAbsences()
  const { create, remove } = useAbsenceMutations()
  const mine = (absences.data ?? []).filter((item) => item.estudante_id === childId && item.data >= todayLocal())

  async function handleCreate() {
    try {
      await create.mutateAsync({ estudante_id: childId, data: date, sentido: direction === '' ? null : direction })
      notifySuccess('Ausência avisada')
    } catch (error) {
      notifyError(error)
    }
  }

  return (
    <Surface className="flex flex-col gap-1 p-4">
      <h2 className="text-section font-semibold text-ink">Avisar ausência</h2>
      <p className="text-caption text-ink-muted">O motorista não espera na parada.</p>
      <div className="grid grid-cols-2 gap-x-3">
        <Field label="Dia da ausência">
          <input type="date" min={todayLocal()} value={date} onChange={(event) => setDate(event.target.value)} />
        </Field>
        <Field label="Viagem">
          <select value={direction} onChange={(event) => setDirection(event.target.value as '' | 'ida' | 'volta')}>
            <option value="">Ida e volta</option>
            <option value="ida">Só ida</option>
            <option value="volta">Só volta</option>
          </select>
        </Field>
      </div>
      <Button className="h-12" disabled={create.isPending || date === ''} onClick={() => void handleCreate()}>
        Avisar ausência
      </Button>
      {mine.length > 0 && (
        <ul className="mt-3 flex flex-col divide-y divide-[var(--line)]">
          {mine.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-2 py-2">
              <span className="text-body text-ink">
                {`${formatDate(item.data)} · ${item.sentido ? DIRECTION_LABEL[item.sentido] : 'Ida e volta'}`}
              </span>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Cancelar ausência de ${formatDate(item.data)}`}
                disabled={remove.isPending}
                onClick={() => remove.mutate(item.id, { onError: notifyError })}
              >
                <Trash2 aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Surface>
  )
}
