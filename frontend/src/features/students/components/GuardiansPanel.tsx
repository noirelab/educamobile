import { Trash2 } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { PageState } from '@/shared/ui/PageState'
import { Panel } from '@/shared/ui/Panel'
import { notifySuccess } from '@/shared/ui/toast'
import { useGuardians, useRemoveGuardian } from '../hooks'
import { InviteDialog } from './InviteDialog'

export function GuardiansPanel({ studentId, canEdit }: { studentId: number; canEdit: boolean }) {
  const { links, users } = useGuardians(studentId)
  const remove = useRemoveGuardian(studentId)
  const names = new Map((users.data?.itens ?? []).map((user) => [user.id, user.nome]))

  return (
    <Panel title="Responsáveis" actions={canEdit ? <InviteDialog studentId={studentId} /> : undefined}>
      {links.isPending && <PageState status="loading" />}
      {links.isError && <PageState status="error" error={links.error} onRetry={() => void links.refetch()} />}
      {links.data?.length === 0 && <PageState status="empty" emptyText="Nenhum responsável vinculado" />}
      {links.data && links.data.length > 0 && (
        <ul className="flex flex-col divide-y divide-[var(--line)]">
          {links.data.map((link) => {
            const name = names.get(link.responsavel_id) ?? `Responsável ${link.responsavel_id}`
            return (
              <li key={link.responsavel_id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-body font-semibold text-ink">{name}</p>
                  <p className="text-caption text-ink-muted">
                    {link.principal ? `${link.parentesco} · principal` : link.parentesco}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span
                    className={
                      link.consentimento_em
                        ? 'rounded-full bg-[rgba(22,163,74,0.15)] px-2.5 py-0.5 text-caption font-semibold text-success-text'
                        : 'rounded-full bg-[rgba(245,158,11,0.15)] px-2.5 py-0.5 text-caption font-semibold text-warning-text'
                    }
                  >
                    {link.consentimento_em ? 'Termo aceito' : 'Termo pendente'}
                  </span>
                  {canEdit && (
                    <ConfirmDialog
                      trigger={
                        <Button variant="ghost" size="icon" aria-label={`Remover ${name}`}>
                          <Trash2 aria-hidden="true" />
                        </Button>
                      }
                      title="Remover responsável"
                      description={`${name} deixa de acompanhar este estudante.`}
                      confirmLabel="Remover"
                      onConfirm={async () => {
                        await remove.mutateAsync(link.responsavel_id)
                        notifySuccess('Responsável removido')
                      }}
                    />
                  )}
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}
