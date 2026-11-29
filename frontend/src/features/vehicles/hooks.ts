import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { components } from '@/shared/api/schema'
import { createTrackerToken, deleteVehicle, getVehicle, listVehicles, revokeTrackerToken, saveVehicle } from './api'

type VeiculoCriar = components['schemas']['VeiculoCriar']

export function useVehicles(pager: { limit: number; offset: number }) {
  return useQuery({
    queryKey: ['vehicles', 'list', pager.limit, pager.offset],
    queryFn: () => listVehicles({ limit: pager.limit, offset: pager.offset }),
    placeholderData: keepPreviousData,
  })
}

export function useVehicle(id: number) {
  return useQuery({ queryKey: ['vehicles', 'detail', id], queryFn: () => getVehicle(id) })
}

export function useSaveVehicle(id?: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: VeiculoCriar) => saveVehicle(id, body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vehicles'], refetchType: 'none' }),
  })
}

export function useDeleteVehicle() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteVehicle,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['vehicles'], refetchType: 'none' }),
  })
}

export function useTrackerToken(id: number) {
  return {
    create: useMutation({ mutationFn: () => createTrackerToken(id) }),
    revoke: useMutation({ mutationFn: () => revokeTrackerToken(id) }),
  }
}
