import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import type { components } from '@/shared/api/schema'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { PageState } from '@/shared/ui/PageState'
import { Surface } from '@/shared/ui/Surface'
import { notifyError, notifySuccess } from '@/shared/ui/toast'
import { useArrivals, useConfirmReceipt } from '../hooks'
import { ARRIVAL_STATE } from '../schemas'

type ChegadaDaViagem = components['schemas']['ChegadaDaViagem']

function ArrivalCard({ arrival }: { arrival: ChegadaDaViagem }) {
  const [selected, setSelected] = useState<number[]>([])
  const confirm = useConfirmReceipt()
  const order = ['aguardando', 'a_caminho', 'recebido']
  const students = [...arrival.alunos].sort((a, b) => order.indexOf(a.situacao) - order.indexOf(b.situacao))

  function toggle(id: number) {
    setSelected((current) => (current.includes(id) ? current.filter((value) => value !== id) : [...current, id]))
  }

  async function handleConfirm() {
    try {
      const result = await confirm.mutateAsync({ tripId: arrival.viagem_id, ids: selected })
      setSelected([])
      notifySuccess(`${result.recebidos} recebimentos confirmados`)
    } catch (error) {
      notifyError(error)
    }
  }

  return (
    <Surface className="flex flex-col gap-3 p-4">
      <div>
        <h2 className="text-section font-semibold text-ink">{arrival.rota}</h2>
        {arrival.placa && <p className="text-caption text-ink-muted">{arrival.placa}</p>}
      </div>
      <ul className="flex flex-col divide-y divide-[var(--line)]">
        {students.map((student) => {
          const state = ARRIVAL_STATE[student.situacao] ?? { label: student.situacao, tone: 'muted' as const }
          const selectable = student.situacao === 'aguardando'
          return (
            <li key={student.estudante_id} className="flex min-h-[52px] items-center justify-between gap-3 py-1">
              {selectable ? (
                <label className="flex flex-1 items-center gap-3 text-body font-semibold text-ink">
                  <input
                    type="checkbox"
                    className="h-6 w-6 accent-[var(--accent)]"
                    checked={selected.includes(student.estudante_id)}
                    onChange={() => toggle(student.estudante_id)}
                  />
                  {student.nome}
                </label>
              ) : (
                <span className="flex-1 pl-9 text-body text-ink">{student.nome}</span>
              )}
              <Badge variant={state.tone}>{state.label}</Badge>
            </li>
          )
        })}
      </ul>
      {students.some((student) => student.situacao === 'aguardando') && (
        <Button className="h-12" disabled={selected.length === 0 || confirm.isPending} onClick={() => void handleConfirm()}>
          {`Confirmar recebimento (${selected.length})`}
        </Button>
      )}
    </Surface>
  )
}

export function ArrivalsPage() {
  const query = useArrivals()

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-title font-semibold text-ink">Chegadas de hoje</h1>
        <Button variant="ghost" disabled={query.isFetching} onClick={() => void query.refetch()}>
          <RefreshCw aria-hidden="true" />
          Atualizar
        </Button>
      </div>
      {query.isPending && <PageState status="loading" />}
      {query.isError && <PageState status="error" error={query.error} onRetry={() => void query.refetch()} />}
      {query.isSuccess && query.data.length === 0 && (
        <Surface className="p-2">
          <PageState status="empty" emptyText="Nenhuma chegada prevista hoje." />
        </Surface>
      )}
      {query.data?.map((arrival) => <ArrivalCard key={arrival.viagem_id} arrival={arrival} />)}
    </>
  )
}
