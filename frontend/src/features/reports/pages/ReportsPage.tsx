import { useState } from 'react'
import { FileDown } from 'lucide-react'
import { todayLocal } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/Field'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Panel } from '@/shared/ui/Panel'
import { notifyError } from '@/shared/ui/toast'
import { useDownloadReport } from '../hooks'
import { REPORTS } from '../schemas'

function monthStart(): string {
  return `${todayLocal().slice(0, 8)}01`
}

export function ReportsPage() {
  const [from, setFrom] = useState(monthStart())
  const [to, setTo] = useState(todayLocal())
  const download = useDownloadReport()

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Relatórios" description="Arquivos CSV gerados pela API. Cada download fica registrado na auditoria.">
        <div className="w-full max-w-[200px]">
          <Field label="De">
            <input type="date" value={from} onChange={(event) => setFrom(event.target.value)} />
          </Field>
        </div>
        <div className="w-full max-w-[200px]">
          <Field label="Até">
            <input type="date" value={to} onChange={(event) => setTo(event.target.value)} />
          </Field>
        </div>
      </PageHeader>
      <div className="grid gap-5 md:grid-cols-2">
        {REPORTS.map((report) => (
          <Panel key={report.kind} title={report.title} caption={report.description}>
            <Button
              variant="secondary"
              aria-label={`Baixar ${report.title}`}
              disabled={download.isPending || from === '' || to === '' || from > to}
              onClick={() => download.mutate({ kind: report.kind, de: from, ate: to }, { onError: notifyError })}
            >
              <FileDown aria-hidden="true" />
              Baixar CSV
            </Button>
          </Panel>
        ))}
      </div>
    </div>
  )
}
