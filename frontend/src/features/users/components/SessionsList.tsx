import { X } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { PageState } from '@/shared/ui/PageState'
import { notifyError } from '@/shared/ui/toast'
import { useRevokeSession, useSessions } from '../hooks'

const dateTime = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

export function SessionsList() {
  const sessions = useSessions()
  const revoke = useRevokeSession()

  if (sessions.isPending) return <PageState status="loading" />
  if (sessions.isError) return <PageState status="error" error={sessions.error} onRetry={() => void sessions.refetch()} />
  if (sessions.data.length === 0) return null

  return (
    <ul className="mb-4 flex flex-col divide-y divide-[var(--line)]">
      {sessions.data.map((session) => {
        const device = session.user_agent ?? 'Aparelho desconhecido'
        return (
          <li key={session.id} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-body text-ink">{device}</p>
              <p className="text-caption text-ink-muted">
                {`Desde ${dateTime.format(new Date(session.criada_em))}${session.ip ? ` · ${session.ip}` : ''}`}
              </p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Encerrar sessão ${device}`}
              disabled={revoke.isPending}
              onClick={() => revoke.mutate(session.id, { onError: notifyError })}
            >
              <X aria-hidden="true" />
            </Button>
          </li>
        )
      })}
    </ul>
  )
}
