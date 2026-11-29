import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { components } from '@/shared/api/schema'
import { DIRECTION_LABEL, STUDENT_STATUS, TRIP_STATUS } from '@/shared/lib/transport'
import { useChannel } from '@/shared/realtime/useChannel'
import { Badge } from '@/shared/ui/badge'
import { Surface } from '@/shared/ui/Surface'
import { LiveBusMap } from './LiveBusMap'

type ViagemDoFilho = components['schemas']['ViagemDoFilho']
type Point = { latitude: number; longitude: number }

export function TripCard({ trip, childId }: { trip: ViagemDoFilho; childId: number }) {
  const queryClient = useQueryClient()
  const [live, setLive] = useState<Point | null>(null)
  const inProgress = trip.status_viagem === 'em_andamento'
  const state = useChannel(inProgress ? `viagem:${trip.viagem_id}` : null, (message) => {
    if (message.tipo === 'posicao' && typeof message.latitude === 'number' && typeof message.longitude === 'number') {
      setLive({ latitude: message.latitude, longitude: message.longitude })
      return
    }
    void queryClient.invalidateQueries({ queryKey: ['guardian', 'today', childId] })
  })
  const point = live ?? trip.posicao
  const allowed = inProgress && state !== 'refused' && state !== 'closed'
  const showMap = allowed && point !== null
  const seconds = trip.previsao?.eta_segundos ?? null
  const eta = seconds === null ? null : Math.max(1, Math.round(seconds / 60))

  return (
    <Surface className="flex flex-col gap-3 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-section font-semibold text-ink">{`Viagem de ${DIRECTION_LABEL[trip.sentido].toLowerCase()}`}</p>
          <p className="text-caption text-ink-muted">
            {[trip.parada_nome, trip.onibus.placa, trip.onibus.motorista_nome].filter(Boolean).join(' · ')}
          </p>
        </div>
        <Badge variant={TRIP_STATUS[trip.status_viagem].tone}>{TRIP_STATUS[trip.status_viagem].label}</Badge>
      </div>
      <div className="flex items-center justify-between gap-2 rounded-[14px] bg-surface-muted px-3 py-2">
        <span className="text-label text-ink-muted">Situação</span>
        <Badge variant={STUDENT_STATUS[trip.situacao_do_filho].tone}>{STUDENT_STATUS[trip.situacao_do_filho].label}</Badge>
      </div>
      {eta !== null && inProgress && <p className="text-body text-ink">{`Chega à parada em cerca de ${eta} min`}</p>}
      {showMap && <LiveBusMap point={point} />}
      {allowed && point === null && <p className="text-caption text-ink-muted">Aguardando a posição do ônibus.</p>}
      {inProgress && !allowed && <p className="text-caption text-ink-muted">Mapa disponível só durante a viagem.</p>}
    </Surface>
  )
}
