import { useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import type { components } from '@/shared/api/schema'
import { ApiError, errorMessage } from '@/shared/api/errors'
import { DIRECTION_LABEL, STUDENT_STATUS, TRIP_STATUS, newEventId } from '@/shared/lib/transport'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { PageState } from '@/shared/ui/PageState'
import { Surface } from '@/shared/ui/Surface'
import { ConcludeDialog, EmergencyDialog } from '../components/RunDialogs'
import { useRunList, useSendEvent, useStartTrip } from '../hooks'

type ItemDaLista = components['schemas']['ItemDaLista']
type TipoEvento = components['schemas']['TipoEvento']

const ACTIONS: Partial<Record<ItemDaLista['status'], { tipo: TipoEvento; label: string; primary: boolean }[]>> = {
  aguardando: [
    { tipo: 'embarque', label: 'Embarcou', primary: true },
    { tipo: 'nao_embarcou', label: 'Não embarcou', primary: false },
  ],
  embarcou: [{ tipo: 'desembarque', label: 'Desceu', primary: true }],
}

export function TripRunPage() {
  const { id } = useParams()
  const tripId = Number(id)
  const list = useRunList(tripId)
  const start = useStartTrip(tripId)
  const send = useSendEvent(tripId)
  const inFlight = useRef(new Set<number>())
  const pendingIds = useRef(new Map<string, string>())
  const [busy, setBusy] = useState<number[]>([])
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({})
  const [startError, setStartError] = useState<string | null>(null)

  async function tap(student: ItemDaLista, tipo: TipoEvento) {
    if (inFlight.current.has(student.estudante_id)) return
    inFlight.current.add(student.estudante_id)
    setBusy((current) => [...current, student.estudante_id])
    setRowErrors((current) => Object.fromEntries(Object.entries(current).filter(([key]) => Number(key) !== student.estudante_id)))
    const key = `${student.estudante_id}:${tipo}`
    const eventId = pendingIds.current.get(key) ?? newEventId()
    pendingIds.current.set(key, eventId)
    try {
      const result = await send.mutateAsync({ id: eventId, tipo, estudante_id: student.estudante_id, parada_id: student.parada_id })
      pendingIds.current.delete(key)
      if (result?.resultado === 'rejeitado') {
        setRowErrors((current) => ({ ...current, [student.estudante_id]: result.motivo ?? 'Registro recusado' }))
      }
    } catch (e) {
      if (!(e instanceof ApiError && e.status === 0)) pendingIds.current.delete(key)
      setRowErrors((current) => ({ ...current, [student.estudante_id]: errorMessage(e) }))
    } finally {
      inFlight.current.delete(student.estudante_id)
      setBusy((current) => current.filter((value) => value !== student.estudante_id))
    }
  }

  if (list.isPending) return <PageState status="loading" />
  if (list.isError) return <PageState status="error" error={list.error} onRetry={() => void list.refetch()} />

  const { viagem, paradas, alunos } = list.data
  const running = viagem.status === 'em_andamento'
  const onBoard = alunos.filter((student) => student.status === 'embarcou').length
  const groups = [
    ...paradas.map((stop) => ({
      key: String(stop.parada_id),
      title: `${stop.ordem + 1}. ${stop.nome}`,
      time: stop.horario_previsto,
      students: alunos.filter((student) => student.parada_id === stop.parada_id),
    })),
    { key: 'other', title: 'Fora da lista', time: null, students: alunos.filter((student) => student.parada_id === null) },
  ].filter((group) => group.students.length > 0)

  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-title font-semibold text-ink">{`Viagem de ${DIRECTION_LABEL[viagem.sentido].toLowerCase()}`}</h1>
          <div className="mt-1 flex items-center gap-2">
            <Badge variant={TRIP_STATUS[viagem.status].tone}>{TRIP_STATUS[viagem.status].label}</Badge>
            {running && <span className="text-label text-ink-muted">{`${onBoard} a bordo`}</span>}
          </div>
        </div>
        {running && <EmergencyDialog tripId={tripId} />}
      </div>

      {viagem.status === 'agendada' && (
        <Button
          className="h-14 w-full text-[17px]"
          disabled={start.isPending}
          onClick={() => {
            setStartError(null)
            start.mutate(undefined, { onError: (e) => setStartError(errorMessage(e)) })
          }}
        >
          Iniciar viagem
        </Button>
      )}
      {startError && (
        <p role="alert" className="rounded-[14px] bg-[rgba(220,38,38,0.1)] p-3 text-body text-danger">
          {startError}
        </p>
      )}

      {groups.map((group) => (
        <Surface key={group.key} className="p-4">
          <h2 className="mb-2 flex items-baseline justify-between gap-2 text-section font-semibold text-ink">
            <span>{group.title}</span>
            {group.time && <span className="font-mono text-[13px] font-normal text-ink-muted">{group.time}</span>}
          </h2>
          <ul className="flex flex-col divide-y divide-[var(--line)]">
            {group.students.map((student) => {
              const actions = running ? (ACTIONS[student.status] ?? []) : []
              const status = STUDENT_STATUS[student.status]
              return (
                <li key={student.estudante_id} className="flex flex-col gap-2 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-body font-semibold text-ink">{student.nome}</p>
                      {student.observacoes_cuidado && <p className="text-caption text-warning-text">{student.observacoes_cuidado}</p>}
                    </div>
                    <Badge variant={status.tone}>{status.label}</Badge>
                  </div>
                  {actions.length > 0 && (
                    <div className={actions.length > 1 ? 'grid grid-cols-2 gap-2' : 'grid gap-2'}>
                      {actions.map((action) => (
                        <Button
                          key={action.tipo}
                          variant={action.primary ? 'default' : 'secondary'}
                          className="h-12"
                          aria-label={`${action.label}: ${student.nome}`}
                          disabled={busy.includes(student.estudante_id)}
                          onClick={() => void tap(student, action.tipo)}
                        >
                          {action.label}
                        </Button>
                      ))}
                    </div>
                  )}
                  {rowErrors[student.estudante_id] && (
                    <p role="alert" className="text-caption text-danger">
                      {rowErrors[student.estudante_id]}
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
        </Surface>
      ))}

      {alunos.length === 0 && (
        <Surface className="p-2">
          <PageState status="empty" emptyText="Nenhuma criança nesta viagem." />
        </Surface>
      )}

      {running && <ConcludeDialog tripId={tripId} />}
    </>
  )
}
