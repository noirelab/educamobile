import { Bell, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageState } from '@/shared/ui/PageState'
import { Surface } from '@/shared/ui/Surface'
import { ConsentDialog } from '../components/ConsentDialog'
import { useChildren, useNotifications } from '../hooks'

export function GuardianHomePage() {
  const children = useChildren()
  const notifications = useNotifications()
  const unread = (notifications.data ?? []).filter((item) => item.lido_em === null).length

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-title font-semibold text-ink">Meus filhos</h1>
        <Link
          to="/guardian/notifications"
          className="focus-ring flex min-h-[44px] items-center gap-2 rounded-[12px] px-3 text-label font-semibold text-accent"
        >
          <Bell size={18} strokeWidth={1.75} aria-hidden="true" />
          {unread > 0 ? `Avisos (${unread})` : 'Avisos'}
        </Link>
      </div>
      {children.isPending && <PageState status="loading" />}
      {children.isError && <PageState status="error" error={children.error} onRetry={() => void children.refetch()} />}
      {children.isSuccess && children.data.length === 0 && (
        <Surface className="p-2">
          <PageState status="empty" emptyText="Nenhuma criança vinculada à sua conta." />
        </Surface>
      )}
      {children.data?.map((child) =>
        child.consentimento_pendente ? (
          <Surface key={child.estudante_id} className="flex flex-col gap-3 p-4">
            <div>
              <p className="text-section font-semibold text-ink">{child.nome}</p>
              <p className="text-caption text-ink-muted">Aceite o termo para acompanhar o transporte.</p>
            </div>
            <ConsentDialog childId={child.estudante_id} childName={child.nome} />
          </Surface>
        ) : (
          <Surface key={child.estudante_id} className="p-0">
            <Link to={`/guardian/children/${child.estudante_id}`} className="flex min-h-[72px] items-center justify-between gap-3 p-4">
              <div>
                <p className="text-section font-semibold text-ink">{child.nome}</p>
                <p className="text-caption text-ink-muted">{child.parentesco}</p>
              </div>
              <ChevronRight size={20} strokeWidth={1.75} aria-hidden="true" className="text-accent" />
            </Link>
          </Surface>
        ),
      )}
    </>
  )
}
