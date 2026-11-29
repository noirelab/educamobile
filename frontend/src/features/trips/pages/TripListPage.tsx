import { useState } from 'react'
import { RefreshCw } from 'lucide-react'
import { todayLocal } from '@/shared/lib/format'
import { DIRECTION_LABEL, TRIP_STATUS } from '@/shared/lib/transport'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { DataTable } from '@/shared/ui/DataTable'
import { Field } from '@/shared/ui/Field'
import { PageHeader } from '@/shared/ui/PageHeader'
import { PageState } from '@/shared/ui/PageState'
import { Panel } from '@/shared/ui/Panel'
import { notifyError, notifySuccess } from '@/shared/ui/toast'
import { useGenerateTrips, useRouteNames, useTrips } from '../hooks'

const TURNO_LABEL = { manha: 'Manhã', tarde: 'Tarde', integral: 'Integral' } as const

export function TripListPage() {
  const [date, setDate] = useState(todayLocal())
  const query = useTrips(date)
  const generate = useGenerateTrips()
  const routeNames = useRouteNames()

  async function handleGenerate() {
    try {
      const created = await generate.mutateAsync(date)
      notifySuccess(created.length === 0 ? 'Nenhuma viagem nova para gerar' : `${created.length} viagens geradas`)
    } catch (error) {
      notifyError(error)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Viagens"
        description="Viagens planejadas e realizadas por data"
        actions={
          <Button onClick={() => void handleGenerate()} disabled={generate.isPending}>
            <RefreshCw aria-hidden="true" />
            Gerar viagens do dia
          </Button>
        }
      >
        <div className="w-full max-w-[220px]">
          <Field label="Data">
            <input type="date" value={date} onChange={(event) => setDate(event.target.value || todayLocal())} />
          </Field>
        </div>
      </PageHeader>
      <Panel dense className="p-0 lg:p-0">
        {query.isPending && <PageState status="loading" />}
        {query.isError && <PageState status="error" error={query.error} onRetry={() => void query.refetch()} />}
        {query.isSuccess && query.data.length === 0 && <PageState status="empty" emptyText="Nenhuma viagem nesta data" />}
        {query.isSuccess && query.data.length > 0 && (
          <DataTable
            embedded
            columns={[
              { key: 'rota', header: 'Rota', cell: (trip) => routeNames.get(trip.rota_id) ?? `Rota ${trip.rota_id}` },
              { key: 'turno', header: 'Turno', cell: (trip) => `${TURNO_LABEL[trip.turno]} · ${DIRECTION_LABEL[trip.sentido]}` },
              {
                key: 'status',
                header: 'Situação',
                cell: (trip) => <Badge variant={TRIP_STATUS[trip.status].tone}>{TRIP_STATUS[trip.status].label}</Badge>,
              },
              {
                key: 'bordo',
                header: 'A bordo',
                cell: (trip) => (trip.totais ? trip.totais.embarcou : '—'),
              },
            ]}
            rows={query.data}
            rowHref={(trip) => `/trips/${trip.id}`}
          />
        )}
      </Panel>
    </div>
  )
}
