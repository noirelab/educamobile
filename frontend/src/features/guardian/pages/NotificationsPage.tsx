import { ChevronLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/shared/lib/utils'
import { PageState } from '@/shared/ui/PageState'
import { Surface } from '@/shared/ui/Surface'
import { useMarkRead, useNotifications } from '../hooks'

const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

export function NotificationsPage() {
  const query = useNotifications()
  const read = useMarkRead()

  return (
    <>
      <Link to="/guardian" className="flex min-h-[44px] w-fit items-center gap-1 text-label font-semibold text-accent">
        <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
        Meus filhos
      </Link>
      <h1 className="text-title font-semibold text-ink">Avisos</h1>
      {query.isPending && <PageState status="loading" />}
      {query.isError && <PageState status="error" error={query.error} onRetry={() => void query.refetch()} />}
      {query.isSuccess && query.data.length === 0 && (
        <Surface className="p-2">
          <PageState status="empty" emptyText="Nenhum aviso." />
        </Surface>
      )}
      {query.isSuccess && query.data.length > 0 && (
        <Surface className="p-0">
          <ul className="flex flex-col divide-y divide-[var(--line)]">
            {query.data.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="focus-ring flex w-full flex-col gap-0.5 p-4 text-left"
                  onClick={() => {
                    if (item.lido_em === null) read.mutate(item.id)
                  }}
                >
                  <span className={cn('text-body text-ink', item.lido_em === null && 'font-semibold')}>{item.titulo}</span>
                  <span className="text-body text-ink-muted">{item.mensagem}</span>
                  <span className="text-caption text-ink-muted">{dateTime.format(new Date(item.criado_em))}</span>
                </button>
              </li>
            ))}
          </ul>
        </Surface>
      )}
    </>
  )
}
