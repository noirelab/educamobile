import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { components } from '@/shared/api/schema'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { DataTable } from '@/shared/ui/DataTable'
import { Field } from '@/shared/ui/Field'
import { PageHeader } from '@/shared/ui/PageHeader'
import { PageState } from '@/shared/ui/PageState'
import { Pager } from '@/shared/ui/Pager'
import { Panel } from '@/shared/ui/Panel'
import { notifyError, notifySuccess } from '@/shared/ui/toast'
import { usePager } from '@/shared/ui/usePager'
import { useSetUserActive, useUsers } from '../hooks'
import { PERFIL_LABEL } from '../labels'

type UsuarioLer = components['schemas']['UsuarioLer']
type Perfil = components['schemas']['Perfil']

const FILTERS: Perfil[] = ['motorista', 'monitor', 'responsavel', 'escola', 'gestor', 'admin']

function ActiveToggle({ user }: { user: UsuarioLer }) {
  const toggle = useSetUserActive()

  if (!user.ativo) {
    return (
      <Button
        variant="ghost"
        size="sm"
        aria-label={`Reativar ${user.nome}`}
        disabled={toggle.isPending}
        onClick={() =>
          toggle.mutate(
            { id: user.id, active: true },
            { onSuccess: () => notifySuccess('Usuário reativado'), onError: notifyError },
          )
        }
      >
        Reativar
      </Button>
    )
  }

  return (
    <ConfirmDialog
      trigger={
        <Button variant="ghost" size="sm" aria-label={`Desativar ${user.nome}`}>
          Desativar
        </Button>
      }
      title="Desativar usuário"
      description={`${user.nome} perde o acesso e todas as sessões são encerradas.`}
      confirmLabel="Desativar"
      onConfirm={async () => {
        await toggle.mutateAsync({ id: user.id, active: false })
        notifySuccess('Usuário desativado')
      }}
    />
  )
}

export function UserListPage() {
  const pager = usePager()
  const [perfil, setPerfil] = useState('')
  const query = useUsers(pager, perfil)
  const rows = query.data?.itens ?? []

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Usuários"
        description="Acessos da equipe, motoristas, escolas e responsáveis"
        actions={
          <Button asChild>
            <Link to="/users/new">
              <Plus aria-hidden="true" />
              Novo usuário
            </Link>
          </Button>
        }
      >
        <div className="w-full max-w-[260px]">
          <Field label="Perfil">
            <select
              value={perfil}
              onChange={(event) => {
                setPerfil(event.target.value)
                pager.reset()
              }}
            >
              <option value="">Todos</option>
              {FILTERS.map((value) => (
                <option key={value} value={value}>
                  {PERFIL_LABEL[value]}
                </option>
              ))}
            </select>
          </Field>
        </div>
      </PageHeader>
      <Panel dense className="p-0 lg:p-0">
        {query.isPending && <PageState status="loading" />}
        {query.isError && <PageState status="error" error={query.error} onRetry={() => void query.refetch()} />}
        {query.isSuccess && rows.length === 0 && <PageState status="empty" emptyText="Nenhum usuário encontrado" />}
        {rows.length > 0 && (
          <DataTable
            embedded
            columns={[
              { key: 'nome', header: 'Nome', cell: (user) => user.nome },
              { key: 'email', header: 'E-mail', cell: (user) => user.email },
              { key: 'perfil', header: 'Perfil', cell: (user) => PERFIL_LABEL[user.perfil] },
              {
                key: 'ativo',
                header: 'Situação',
                cell: (user) => <Badge variant={user.ativo ? 'success' : 'muted'}>{user.ativo ? 'Ativo' : 'Inativo'}</Badge>,
              },
              { key: 'acoes', header: '', cell: (user) => <ActiveToggle user={user} /> },
            ]}
            rows={rows}
          />
        )}
        {query.isSuccess && <Pager pager={pager} rows={rows} />}
      </Panel>
    </div>
  )
}
