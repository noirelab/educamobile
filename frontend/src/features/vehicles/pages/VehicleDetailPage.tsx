import { useState } from 'react'
import { KeyRound, Pencil, Trash2 } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { errorMessage } from '@/shared/api/errors'
import { canWrite } from '@/shared/auth/permissions'
import { useAuth } from '@/shared/auth/useAuth'
import { formatDate } from '@/shared/lib/format'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/shared/ui/dialog'
import { PageHeader } from '@/shared/ui/PageHeader'
import { PageState } from '@/shared/ui/PageState'
import { Panel } from '@/shared/ui/Panel'
import { notifySuccess } from '@/shared/ui/toast'
import { useDeleteVehicle, useTrackerToken, useVehicle } from '../hooks'

function TrackerTokenDialog({ vehicleId }: { vehicleId: number }) {
  const [open, setOpen] = useState(false)
  const [token, setToken] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const { create } = useTrackerToken(vehicleId)

  function handleOpenChange(next: boolean) {
    setOpen(next)
    if (!next) {
      setToken(null)
      setError(null)
    }
  }

  async function generate() {
    setError(null)
    try {
      setToken((await create.mutateAsync()).token)
    } catch (e) {
      setError(errorMessage(e))
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="secondary">
          <KeyRound aria-hidden="true" />
          Gerar token do rastreador
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Token do rastreador</DialogTitle>
          <DialogDescription>
            O rastreador ou o celular do ônibus usa este token para enviar a posição. Gerar um novo invalida o anterior.
          </DialogDescription>
        </DialogHeader>
        {error && (
          <p role="alert" className="text-caption text-danger">
            {error}
          </p>
        )}
        {token && (
          <div className="flex flex-col gap-2">
            <p className="break-all rounded-[14px] bg-accent-soft px-4 py-3 font-mono text-[13px] text-accent">{token}</p>
            <p className="text-caption text-ink-muted">Copie agora. O token não aparece de novo.</p>
          </div>
        )}
        <DialogFooter>
          {token ? (
            <Button onClick={() => handleOpenChange(false)}>Concluído</Button>
          ) : (
            <>
              <Button variant="secondary" onClick={() => handleOpenChange(false)}>
                Cancelar
              </Button>
              <Button onClick={() => void generate()} disabled={create.isPending}>
                Gerar
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function VehicleDetailPage() {
  const { id } = useParams()
  const vehicleId = Number(id)
  const navigate = useNavigate()
  const { role } = useAuth()
  const query = useVehicle(vehicleId)
  const remove = useDeleteVehicle()
  const { revoke } = useTrackerToken(vehicleId)
  const canEdit = role !== null && canWrite(role, 'vehicles')

  if (query.isPending) return <PageState status="loading" />
  if (query.isError) return <PageState status="error" error={query.error} onRetry={() => void query.refetch()} />

  const vehicle = query.data

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={vehicle.placa}
        description={`${vehicle.modelo} · ${vehicle.ano}`}
        actions={
          canEdit && (
            <>
              <Button asChild variant="secondary">
                <Link to={`/vehicles/${vehicle.id}/edit`}>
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
                title="Excluir veículo"
                description="Esta ação não pode ser desfeita."
                confirmLabel="Excluir"
                onConfirm={async () => {
                  await remove.mutateAsync(vehicle.id)
                  notifySuccess('Veículo excluído')
                  navigate('/vehicles')
                }}
              />
            </>
          )
        }
      />
      <div className="grid items-start gap-6 lg:grid-cols-[1.6fr_1fr]">
        <Panel title="Dados">
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <dt className="text-label text-ink-muted">Lugares</dt>
              <dd className="text-body font-medium text-ink">{vehicle.capacidade}</dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-label text-ink-muted">Vistoria válida até</dt>
              <dd className="flex items-center gap-2 text-body font-medium text-ink">
                {formatDate(vehicle.vistoria_valida_ate)}
                {vehicle.vistoria_vencida && <Badge variant="destructive">Vistoria vencida</Badge>}
              </dd>
            </div>
            <div className="flex flex-col gap-1">
              <dt className="text-label text-ink-muted">Situação</dt>
              <dd>
                <Badge variant={vehicle.ativo ? 'success' : 'muted'}>{vehicle.ativo ? 'Ativo' : 'Inativo'}</Badge>
              </dd>
            </div>
          </dl>
        </Panel>
        {canEdit && (
          <Panel title="Rastreador" caption="Envio da posição do ônibus durante a viagem">
            <div className="flex flex-wrap gap-2">
              <TrackerTokenDialog vehicleId={vehicle.id} />
              <ConfirmDialog
                trigger={<Button variant="ghost">Revogar token</Button>}
                title="Revogar token do rastreador"
                description="O rastreador para de enviar posições até receber um token novo."
                confirmLabel="Revogar"
                onConfirm={async () => {
                  await revoke.mutateAsync()
                  notifySuccess('Token revogado')
                }}
              />
            </div>
          </Panel>
        )}
      </div>
    </div>
  )
}
