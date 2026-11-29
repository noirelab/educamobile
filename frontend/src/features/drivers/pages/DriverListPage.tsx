import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { canWrite } from '@/shared/auth/permissions'
import { useAuth } from '@/shared/auth/useAuth'
import { formatDate } from '@/shared/lib/format'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { DataTable } from '@/shared/ui/DataTable'
import { PageHeader } from '@/shared/ui/PageHeader'
import { PageState } from '@/shared/ui/PageState'
import { Pager } from '@/shared/ui/Pager'
import { Panel } from '@/shared/ui/Panel'
import { usePager } from '@/shared/ui/usePager'
import { useDrivers, useExpiring } from '../hooks'
import { DOCUMENT_LABEL } from '../schemas'

export function DriverListPage() {
  const pager = usePager()
  const { role } = useAuth()
  const query = useDrivers(pager)
  const expiring = useExpiring()
  const rows = query.data?.itens ?? []
  const canEdit = role !== null && canWrite(role, 'drivers')
  const warnings = new Map<number, string>()
  for (const doc of expiring.data ?? []) {
    const label = DOCUMENT_LABEL[doc.documento]
    warnings.set(
      doc.usuario_id,
      doc.dias_restantes < 0 ? `${label} vencido` : `${label} vence em ${doc.dias_restantes} dias`,
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Motoristas"
        description="Habilitação e curso de transporte escolar"
        actions={
          canEdit && (
            <Button asChild>
              <Link to="/drivers/new">
                <Plus aria-hidden="true" />
                Novo motorista
              </Link>
            </Button>
          )
        }
      />
      <Panel dense className="p-0 lg:p-0">
        {query.isPending && <PageState status="loading" />}
        {query.isError && <PageState status="error" error={query.error} onRetry={() => void query.refetch()} />}
        {query.isSuccess && rows.length === 0 && <PageState status="empty" emptyText="Nenhum motorista cadastrado" />}
        {rows.length > 0 && (
          <DataTable
            embedded
            columns={[
              { key: 'nome', header: 'Nome', cell: (item) => item.nome },
              { key: 'cnh', header: 'CNH', cell: (item) => `${item.categoria_cnh} · final ${item.cnh_final}` },
              { key: 'validade', header: 'CNH válida até', cell: (item) => formatDate(item.cnh_valida_ate) },
              {
                key: 'situacao',
                header: 'Situação',
                cell: (item) => {
                  const warning = warnings.get(item.usuario_id)
                  if (!item.habilitacao.pode_dirigir) return <Badge variant="destructive">Não pode dirigir</Badge>
                  if (warning) return <Badge variant="warning">{warning}</Badge>
                  return <Badge variant="success">Habilitado</Badge>
                },
              },
            ]}
            rows={rows}
            rowHref={(item) => `/drivers/${item.usuario_id}`}
          />
        )}
        {query.isSuccess && <Pager pager={pager} rows={rows} />}
      </Panel>
    </div>
  )
}
