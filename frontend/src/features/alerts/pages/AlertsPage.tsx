import { useState } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/Field'
import { PageHeader } from '@/shared/ui/PageHeader'
import { PageState } from '@/shared/ui/PageState'
import { Panel } from '@/shared/ui/Panel'
import { notifyError } from '@/shared/ui/toast'
import { useAlertAction, useAlerts } from '../hooks'
import { ALERT_STATE } from '../schemas'

const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

export function AlertsPage() {
  const [show, setShow] = useState<'open' | 'all'>('open')
  const [severidade, setSeveridade] = useState('')
  const query = useAlerts(show === 'open', severidade)
  const action = useAlertAction()

  function act(id: number, kind: 'reconhecer' | 'resolver') {
    action.mutate({ id, action: kind }, { onError: notifyError })
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Alertas" description="Atrasos, desvios, falta de sinal e emergências">
        <div className="w-full max-w-[200px]">
          <Field label="Mostrar">
            <select value={show} onChange={(event) => setShow(event.target.value as 'open' | 'all')}>
              <option value="open">Abertos</option>
              <option value="all">Todos</option>
            </select>
          </Field>
        </div>
        <div className="w-full max-w-[200px]">
          <Field label="Gravidade">
            <select value={severidade} onChange={(event) => setSeveridade(event.target.value)}>
              <option value="">Todas</option>
              <option value="critico">Crítico</option>
              <option value="aviso">Aviso</option>
            </select>
          </Field>
        </div>
      </PageHeader>
      <Panel dense>
        {query.isPending && <PageState status="loading" />}
        {query.isError && <PageState status="error" error={query.error} onRetry={() => void query.refetch()} />}
        {query.isSuccess && query.data.length === 0 && (
          <PageState status="empty" emptyText={show === 'open' ? 'Nenhum alerta aberto' : 'Nenhum alerta'} />
        )}
        {query.isSuccess && query.data.length > 0 && (
          <ul className="flex flex-col divide-y divide-[var(--line)]">
            {query.data.map((alert) => {
              const critical = alert.severidade === 'critico'
              return (
                <li key={alert.id} className="flex flex-wrap items-start gap-3 py-3">
                  <AlertTriangle
                    size={18}
                    strokeWidth={1.75}
                    aria-hidden="true"
                    className={critical ? 'mt-0.5 shrink-0 text-danger' : 'mt-0.5 shrink-0 text-warning'}
                  />
                  <div className="min-w-0 flex-1">
                    <p className={critical ? 'text-body font-semibold text-danger' : 'text-body font-semibold text-ink'}>
                      {alert.mensagem}
                    </p>
                    <p className="text-caption text-ink-muted">
                      {dateTime.format(new Date(alert.criado_em))}
                      {alert.viagem_id && (
                        <>
                          {' · '}
                          <Link className="text-accent" to={`/trips/${alert.viagem_id}`}>
                            Ver viagem
                          </Link>
                        </>
                      )}
                    </p>
                  </div>
                  <Badge variant={alert.situacao === 'resolvido' ? 'success' : alert.situacao === 'reconhecido' ? 'default' : critical ? 'destructive' : 'warning'}>
                    {ALERT_STATE[alert.situacao] ?? alert.situacao}
                  </Badge>
                  {alert.situacao === 'aberto' && (
                    <Button size="sm" variant="secondary" disabled={action.isPending} onClick={() => act(alert.id, 'reconhecer')}>
                      Reconhecer
                    </Button>
                  )}
                  {alert.situacao !== 'resolvido' && (
                    <Button size="sm" disabled={action.isPending} onClick={() => act(alert.id, 'resolver')}>
                      Resolver
                    </Button>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
    </div>
  )
}
