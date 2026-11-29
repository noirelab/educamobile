import { AlertTriangle, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DIRECTION_LABEL, TRIP_STATUS } from '@/shared/lib/transport'
import { Badge } from '@/shared/ui/badge'
import { PageState } from '@/shared/ui/PageState'
import { Surface } from '@/shared/ui/Surface'
import { useMyLicense, useTodayTrips } from '../hooks'
import { TURNO_LABEL } from '../schemas'

export function DriverHomePage() {
  const trips = useTodayTrips()
  const license = useMyLicense()

  return (
    <>
      <h1 className="text-title font-semibold text-ink">Minhas viagens</h1>
      {license.data && !license.data.pode_dirigir && (
        <div role="alert" className="flex gap-2 rounded-[14px] bg-[rgba(220,38,38,0.1)] p-3 text-body text-danger">
          <AlertTriangle size={18} strokeWidth={1.75} aria-hidden="true" className="mt-0.5 shrink-0" />
          <span>{license.data.motivos.join('. ')}</span>
        </div>
      )}
      {trips.isPending && <PageState status="loading" />}
      {trips.isError && <PageState status="error" error={trips.error} onRetry={() => void trips.refetch()} />}
      {trips.isSuccess && trips.data.length === 0 && (
        <Surface className="p-2">
          <PageState status="empty" emptyText="Nenhuma viagem para hoje." />
        </Surface>
      )}
      {trips.data?.map((trip) => (
        <Surface key={trip.id} className="p-0">
          <Link to={`/driver/trips/${trip.id}`} className="flex min-h-[72px] items-center justify-between gap-3 p-4">
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-section font-semibold text-ink">{`${DIRECTION_LABEL[trip.sentido]} · ${TURNO_LABEL[trip.turno]}`}</span>
              <Badge variant={TRIP_STATUS[trip.status].tone} className="w-fit">
                {TRIP_STATUS[trip.status].label}
              </Badge>
            </div>
            <span className="flex items-center gap-1 text-label font-semibold text-accent">
              Abrir
              <ChevronRight size={18} strokeWidth={1.75} aria-hidden="true" />
            </span>
          </Link>
        </Surface>
      ))}
    </>
  )
}
