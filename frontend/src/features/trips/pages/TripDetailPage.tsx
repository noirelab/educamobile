import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useParams } from 'react-router-dom'
import { formatDate } from '@/shared/lib/format'
import { DIRECTION_LABEL, STUDENT_STATUS, TRIP_STATUS } from '@/shared/lib/transport'
import { useChannel } from '@/shared/realtime/useChannel'
import { Badge } from '@/shared/ui/badge'
import { PageHeader } from '@/shared/ui/PageHeader'
import { PageState } from '@/shared/ui/PageState'
import { Panel } from '@/shared/ui/Panel'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/shared/ui/tabs'
import { CancelTripDialog, CorrectionDialog, CrewDialog } from '../components/TripDialogs'
import { TripMap } from '../components/TripMap'
import { useRouteNames, useTrip, useTripEvents, useTripList, useTripMap } from '../hooks'

const EVENT_LABEL: Record<string, string> = {
  embarque: 'Embarque',
  nao_embarcou: 'Não embarcou',
  desembarque: 'Desembarque',
  embarque_fora_da_lista: 'Embarque fora da lista',
  onibus_vazio: 'Ônibus vazio conferido',
  correcao: 'Correção da gestão',
}

const time = new Intl.DateTimeFormat('pt-BR', { timeStyle: 'short' })

export function TripDetailPage() {
  const { id } = useParams()
  const tripId = Number(id)
  const queryClient = useQueryClient()
  const [tab, setTab] = useState('list')
  const trip = useTrip(tripId)
  const list = useTripList(tripId)
  const events = useTripEvents(tripId)
  const map = useTripMap(tripId, tab === 'map')
  const routeNames = useRouteNames()

  useChannel(`viagem:${tripId}`, (message) => {
    if (message.tipo === 'posicao') {
      void queryClient.invalidateQueries({ queryKey: ['trips', 'detail', tripId, 'live'] })
      return
    }
    void queryClient.invalidateQueries({ queryKey: ['trips', 'detail', tripId] })
  })

  if (trip.isPending) return <PageState status="loading" />
  if (trip.isError) return <PageState status="error" error={trip.error} onRetry={() => void trip.refetch()} />

  const data = trip.data
  const status = TRIP_STATUS[data.status]
  const open = data.status === 'agendada' || data.status === 'em_andamento'
  const students = list.data?.alunos ?? []
  const names = new Map(students.map((student) => [student.estudante_id, student.nome]))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={routeNames.get(data.rota_id) ?? `Viagem ${data.id}`}
        description={`${formatDate(data.data)} · ${DIRECTION_LABEL[data.sentido]}`}
        actions={
          <>
            {open && <CrewDialog trip={data} />}
            {data.status !== 'cancelada' && <CorrectionDialog tripId={data.id} students={students} />}
            {open && <CancelTripDialog tripId={data.id} />}
          </>
        }
      >
        <Badge variant={status.tone}>{status.label}</Badge>
        {data.motivo_cancelamento && <span className="text-caption text-ink-muted">{data.motivo_cancelamento}</span>}
      </PageHeader>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="list">Lista</TabsTrigger>
          <TabsTrigger value="events">Eventos</TabsTrigger>
          <TabsTrigger value="map">Mapa</TabsTrigger>
        </TabsList>
        <TabsContent value="list">
          <Panel dense>
            {list.isPending && <PageState status="loading" />}
            {list.isError && <PageState status="error" error={list.error} onRetry={() => void list.refetch()} />}
            {list.isSuccess && students.length === 0 && <PageState status="empty" emptyText="Nenhuma criança nesta viagem" />}
            {students.length > 0 && (
              <ul className="flex flex-col divide-y divide-[var(--line)]">
                {students.map((student) => (
                  <li key={student.estudante_id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-body font-semibold text-ink">{student.nome}</p>
                      <p className="text-caption text-ink-muted">{student.parada_nome ?? 'Fora da lista'}</p>
                    </div>
                    <Badge variant={STUDENT_STATUS[student.status].tone}>{STUDENT_STATUS[student.status].label}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </TabsContent>
        <TabsContent value="events">
          <Panel dense>
            {events.isPending && <PageState status="loading" />}
            {events.isError && <PageState status="error" error={events.error} onRetry={() => void events.refetch()} />}
            {events.isSuccess && events.data.length === 0 && <PageState status="empty" emptyText="Nenhum evento registrado" />}
            {events.isSuccess && events.data.length > 0 && (
              <ol className="flex flex-col divide-y divide-[var(--line)]">
                {events.data.map((event) => (
                  <li key={event.id} className="flex items-start justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <p className="text-body font-semibold text-ink">{EVENT_LABEL[event.tipo] ?? event.tipo}</p>
                      <p className="text-caption text-ink-muted">
                        {[event.estudante_id ? names.get(event.estudante_id) : null, event.justificativa, event.anomalia]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[13px] text-ink-muted">{time.format(new Date(event.hora_aparelho))}</span>
                  </li>
                ))}
              </ol>
            )}
          </Panel>
        </TabsContent>
        <TabsContent value="map">
          <Panel className="p-2.5 lg:p-2.5">
            {(map.path.isPending || list.isPending) && <PageState status="loading" />}
            {map.path.isError && <PageState status="error" error={map.path.error} onRetry={() => void map.path.refetch()} />}
            {map.path.isSuccess && list.isSuccess && (
              <TripMap stops={list.data.paradas} path={map.path.data} position={map.live.data?.posicao ?? null} />
            )}
          </Panel>
        </TabsContent>
      </Tabs>
    </div>
  )
}
