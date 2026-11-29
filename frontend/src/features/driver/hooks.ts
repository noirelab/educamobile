import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { components } from '@/shared/api/schema'
import { useChannel } from '@/shared/realtime/useChannel'
import { concludeTrip, getMyLicense, getRunList, listTodayTrips, raiseEmergency, sendEvent, startTrip } from './api'

type TipoEvento = components['schemas']['TipoEvento']

export function useTodayTrips() {
  return useQuery({ queryKey: ['driver', 'today'], queryFn: listTodayTrips })
}

export function useMyLicense() {
  return useQuery({ queryKey: ['driver', 'license'], queryFn: getMyLicense })
}

export function useRunList(id: number) {
  const queryClient = useQueryClient()
  useChannel(`viagem:${id}`, (message) => {
    if (message.tipo !== 'posicao') void queryClient.invalidateQueries({ queryKey: ['driver', 'run', id] })
  })
  return useQuery({ queryKey: ['driver', 'run', id], queryFn: () => getRunList(id) })
}

function useRunMutation<T, R>(id: number, fn: (input: T) => Promise<R>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['driver', 'run', id] }),
  })
}

export function useStartTrip(id: number) {
  return useRunMutation(id, () => startTrip(id))
}

export function useSendEvent(id: number) {
  return useRunMutation(id, async (input: { id: string; tipo: TipoEvento; estudante_id?: number; parada_id?: number | null }) => {
    const [result] = await sendEvent(id, {
      id: input.id,
      tipo: input.tipo,
      hora_aparelho: new Date().toISOString(),
      estudante_id: input.estudante_id ?? null,
      parada_id: input.parada_id ?? null,
    })
    return result
  })
}

export function useConclude(id: number) {
  return useRunMutation(id, () => concludeTrip(id))
}

export function useEmergency(id: number) {
  return useRunMutation(id, (observacao: string | null) => raiseEmergency(id, observacao))
}
