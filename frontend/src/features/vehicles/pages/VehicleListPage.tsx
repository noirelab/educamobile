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
import { useVehicles } from '../hooks'

export function VehicleListPage() {
  const pager = usePager()
  const { role } = useAuth()
  const query = useVehicles(pager)
  const rows = query.data?.itens ?? []
  const canEdit = role !== null && canWrite(role, 'vehicles')

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Veículos"
        description={query.data ? `${query.data.total} no total` : 'Frota do transporte escolar'}
        actions={
          canEdit && (
            <Button asChild>
              <Link to="/vehicles/new">
                <Plus aria-hidden="true" />
                Novo veículo
              </Link>
            </Button>
          )
        }
      />
      <Panel dense className="p-0 lg:p-0">
        {query.isPending && <PageState status="loading" />}
        {query.isError && <PageState status="error" error={query.error} onRetry={() => void query.refetch()} />}
        {query.isSuccess && rows.length === 0 && <PageState status="empty" emptyText="Nenhum veículo cadastrado" />}
        {rows.length > 0 && (
          <DataTable
            embedded
            columns={[
              { key: 'placa', header: 'Placa', cell: (item) => item.placa },
              { key: 'modelo', header: 'Modelo', cell: (item) => `${item.modelo} · ${item.ano}` },
              { key: 'capacidade', header: 'Lugares', cell: (item) => item.capacidade },
              {
                key: 'vistoria',
                header: 'Vistoria',
                cell: (item) =>
                  item.vistoria_vencida ? (
                    <Badge variant="destructive">Vistoria vencida</Badge>
                  ) : (
                    formatDate(item.vistoria_valida_ate)
                  ),
              },
              {
                key: 'ativo',
                header: 'Situação',
                cell: (item) => <Badge variant={item.ativo ? 'success' : 'muted'}>{item.ativo ? 'Ativo' : 'Inativo'}</Badge>,
              },
            ]}
            rows={rows}
            rowHref={(item) => `/vehicles/${item.id}`}
          />
        )}
        {query.isSuccess && <Pager pager={pager} rows={rows} />}
      </Panel>
    </div>
  )
}
