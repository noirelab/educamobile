import { Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { canWrite } from '@/shared/auth/permissions'
import { useAuth } from '@/shared/auth/useAuth'
import { formatDate } from '@/shared/lib/format'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { PageHeader } from '@/shared/ui/PageHeader'
import { PageState } from '@/shared/ui/PageState'
import { Panel } from '@/shared/ui/Panel'
import { notifySuccess } from '@/shared/ui/toast'
import { useDeleteDriver, useDriver } from '../hooks'

export function DriverDetailPage() {
  const { id } = useParams()
  const driverId = Number(id)
  const navigate = useNavigate()
  const { role } = useAuth()
  const query = useDriver(driverId)
  const remove = useDeleteDriver()
  const canEdit = role !== null && canWrite(role, 'drivers')

  if (query.isPending) return <PageState status="loading" />
  if (query.isError) return <PageState status="error" error={query.error} onRetry={() => void query.refetch()} />

  const driver = query.data
  const items = [
    ['E-mail', driver.email],
    ['CNH', `${driver.cnh} · categoria ${driver.categoria_cnh}`],
    ['CNH válida até', formatDate(driver.cnh_valida_ate)],
    ['Curso de transporte escolar até', formatDate(driver.curso_transporte_escolar_ate)],
  ]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={driver.nome}
        actions={
          canEdit && (
            <>
              <Button asChild variant="secondary">
                <Link to={`/drivers/${driver.usuario_id}/edit`}>
                  <Pencil aria-hidden="true" />
                  Editar
                </Link>
              </Button>
              <ConfirmDialog
                trigger={
                  <Button variant="danger-outline">
                    <Trash2 aria-hidden="true" />
                    Excluir
                  </Button>
                }
                title="Excluir motorista"
                description="O usuário continua existindo; só o cadastro de motorista sai."
                confirmLabel="Excluir"
                onConfirm={async () => {
                  await remove.mutateAsync(driver.usuario_id)
                  notifySuccess('Motorista excluído')
                  navigate('/drivers')
                }}
              />
            </>
          )
        }
      >
        <Badge variant={driver.habilitacao.pode_dirigir ? 'success' : 'destructive'}>
          {driver.habilitacao.pode_dirigir ? 'Pode dirigir' : 'Não pode dirigir'}
        </Badge>
      </PageHeader>
      <Panel title="Habilitação">
        <dl className="grid gap-4 sm:grid-cols-2">
          {items.map(([label, value]) => (
            <div key={label} className="flex flex-col gap-1">
              <dt className="text-label text-ink-muted">{label}</dt>
              <dd className="text-body font-medium text-ink">{value}</dd>
            </div>
          ))}
        </dl>
        {driver.habilitacao.motivos.length > 0 && (
          <ul className="mt-4 flex flex-col gap-1 rounded-[14px] bg-[rgba(220,38,38,0.08)] p-3 text-body text-danger">
            {driver.habilitacao.motivos.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}
