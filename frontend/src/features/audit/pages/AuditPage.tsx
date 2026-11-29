import { DataTable } from '@/shared/ui/DataTable'
import { PageHeader } from '@/shared/ui/PageHeader'
import { PageState } from '@/shared/ui/PageState'
import { Pager } from '@/shared/ui/Pager'
import { Panel } from '@/shared/ui/Panel'
import { usePager } from '@/shared/ui/usePager'
import { useAudit } from '../hooks'
import { dateTime } from '../schemas'

export function AuditPage() {
  const pager = usePager()
  const query = useAudit(pager)
  const rows = query.data ?? []

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Auditoria" description="Quem fez o quê, quando e de onde" />
      <Panel dense className="p-0 lg:p-0">
        {query.isPending && <PageState status="loading" />}
        {query.isError && <PageState status="error" error={query.error} onRetry={() => void query.refetch()} />}
        {query.isSuccess && rows.length === 0 && <PageState status="empty" emptyText="Nenhum registro" />}
        {rows.length > 0 && (
          <DataTable
            embedded
            columns={[
              { key: 'em', header: 'Quando', cell: (row) => dateTime.format(new Date(row.em)) },
              { key: 'usuario', header: 'Usuário', cell: (row) => (row.usuario_id === null ? '—' : `#${row.usuario_id}`) },
              { key: 'acao', header: 'Ação', cell: (row) => row.acao },
              { key: 'recurso', header: 'Recurso', cell: (row) => (row.recurso ? `${row.recurso}${row.recurso_id ? ` #${row.recurso_id}` : ''}` : '—') },
              { key: 'ip', header: 'IP', cell: (row) => row.ip ?? '—' },
            ]}
            rows={rows}
          />
        )}
        {query.isSuccess && <Pager pager={pager} rows={rows} />}
      </Panel>
    </div>
  )
}
