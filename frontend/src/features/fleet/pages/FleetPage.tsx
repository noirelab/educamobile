import { AlertTriangle, Bus, CalendarClock, CircleCheck, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { DIRECTION_LABEL, TRIP_STATUS } from '@/shared/lib/transport'
import { Badge } from '@/shared/ui/badge'
import { KpiCard } from '@/shared/ui/KpiCard'
import { PageHeader } from '@/shared/ui/PageHeader'
import { PageState } from '@/shared/ui/PageState'
import { Panel } from '@/shared/ui/Panel'
import { FleetMap } from '../components/FleetMap'
import { useFleet } from '../hooks'

export function FleetPage() {
  const { fleet, alerts, live } = useFleet()
  const items = fleet.data ?? []
  const count = (status: string) => items.filter((item) => item.status === status).length
  const onBoard = items.reduce((total, item) => total + item.alunos_a_bordo, 0)
  const loading = fleet.isPending

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Painel da frota" description="Viagens e ônibus de hoje">
        <Badge variant={live === 'live' ? 'success' : 'muted'}>{live === 'live' ? 'Ao vivo' : 'Reconectando'}</Badge>
      </PageHeader>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Em andamento" value={count('em_andamento')} icon={Bus} loading={loading} />
        <KpiCard label="Agendadas" value={count('agendada')} icon={CalendarClock} loading={loading} />
        <KpiCard label="Concluídas" value={count('concluida')} icon={CircleCheck} loading={loading} />
        <KpiCard label="Crianças a bordo" value={onBoard} icon={Users} loading={loading} />
      </div>
      {fleet.isError && <PageState status="error" error={fleet.error} onRetry={() => void fleet.refetch()} />}
      {fleet.isSuccess && items.length === 0 && (
        <Panel>
          <PageState status="empty" emptyText="Nenhuma viagem hoje." />
        </Panel>
      )}
      {items.length > 0 && (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          <Panel className="p-2.5 lg:p-2.5">
            <FleetMap items={items} />
          </Panel>
          <div className="flex flex-col gap-5">
            <Panel title="Alertas abertos" actions={<Link className="text-label text-accent" to="/alerts">Ver todos</Link>}>
              {alerts.isSuccess && alerts.data.length === 0 && <p className="text-body text-ink-muted">Nenhum alerta aberto.</p>}
              <ul className="flex flex-col gap-2">
                {(alerts.data ?? []).slice(0, 5).map((alert) => (
                  <li key={alert.id} className="flex items-start gap-2 text-body text-ink">
                    <AlertTriangle
                      size={16}
                      strokeWidth={1.75}
                      aria-hidden="true"
                      className={alert.severidade === 'critico' ? 'mt-0.5 shrink-0 text-danger' : 'mt-0.5 shrink-0 text-warning'}
                    />
                    <span>{alert.mensagem}</span>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="Viagens de hoje" dense>
              <ul className="flex flex-col divide-y divide-[var(--line)]">
                {items.map((item) => (
                  <li key={item.viagem_id}>
                    <Link to={`/trips/${item.viagem_id}`} className="flex items-center justify-between gap-3 py-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-body font-semibold text-ink">{item.rota_nome}</p>
                        <p className="text-caption text-ink-muted">
                          {[DIRECTION_LABEL[item.sentido], item.motorista_nome, item.atraso_min ? `${item.atraso_min} min de atraso` : null]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>
                      <Badge variant={TRIP_STATUS[item.status].tone}>{TRIP_STATUS[item.status].label}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      )}
    </div>
  )
}
