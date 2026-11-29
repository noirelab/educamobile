import { ChevronLeft } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { PageState } from '@/shared/ui/PageState'
import { Surface } from '@/shared/ui/Surface'
import { AbsenceForm } from '../components/AbsenceForm'
import { TripCard } from '../components/TripCard'
import { useChild, useChildToday } from '../hooks'

export function ChildPage() {
  const { id } = useParams()
  const childId = Number(id)
  const child = useChild(childId)
  const today = useChildToday(childId)

  if (child.isPending) return <PageState status="loading" />
  if (child.isError) return <PageState status="error" error={child.error} onRetry={() => void child.refetch()} />

  const contact = child.data.contato_emergencia

  return (
    <>
      <Link to="/guardian" className="flex min-h-[44px] w-fit items-center gap-1 text-label font-semibold text-accent">
        <ChevronLeft size={18} strokeWidth={1.75} aria-hidden="true" />
        Meus filhos
      </Link>
      <div>
        <h1 className="text-title font-semibold text-ink">{child.data.nome}</h1>
        <p className="text-caption text-ink-muted">{child.data.parada ? `Parada ${child.data.parada.nome}` : 'Sem parada definida'}</p>
      </div>
      <h2 className="text-section font-semibold text-ink">Hoje</h2>
      {today.isPending && <PageState status="loading" />}
      {today.isError && <PageState status="error" error={today.error} onRetry={() => void today.refetch()} />}
      {today.isSuccess && today.data.viagens.length === 0 && (
        <Surface className="p-2">
          <PageState status="empty" emptyText="Sem viagem hoje." />
        </Surface>
      )}
      {today.data?.viagens.map((trip) => <TripCard key={trip.viagem_id} trip={trip} childId={childId} />)}
      <AbsenceForm childId={childId} />
      <Surface className="flex flex-col gap-1 p-4">
        <h2 className="text-section font-semibold text-ink">Contato de emergência</h2>
        <p className="text-body text-ink">
          {contact ? `${contact.nome}${contact.parentesco ? ` (${contact.parentesco})` : ''} · ${contact.telefone}` : 'Nenhum contato cadastrado.'}
        </p>
        <p className="text-caption text-ink-muted">Para trocar, fale com a secretaria.</p>
      </Surface>
    </>
  )
}
