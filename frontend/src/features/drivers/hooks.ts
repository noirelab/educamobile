import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { components } from '@/shared/api/schema'
import { createDriver, deleteDriver, getDriver, listDriverUsers, listDrivers, listExpiring, updateDriver } from './api'

type MotoristaCriar = components['schemas']['MotoristaCriar']

export function useDrivers(pager: { limit: number; offset: number }) {
  return useQuery({
    queryKey: ['drivers', 'list', pager.limit, pager.offset],
    queryFn: () => listDrivers({ limit: pager.limit, offset: pager.offset }),
    placeholderData: keepPreviousData,
  })
}

export function useExpiring() {
  return useQuery({ queryKey: ['drivers', 'expiring'], queryFn: listExpiring })
}

export function useDriver(id: number) {
  return useQuery({ queryKey: ['drivers', 'detail', id], queryFn: () => getDriver(id) })
}

export function useDriverUsers(enabled: boolean) {
  return useQuery({ queryKey: ['drivers', 'users'], queryFn: listDriverUsers, enabled })
}

export function useSaveDriver(id?: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ usuario_id, ...rest }: MotoristaCriar) =>
      id === undefined ? createDriver({ usuario_id, ...rest }) : updateDriver(id, rest),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['drivers'], refetchType: 'none' }),
  })
}

export function useDeleteDriver() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteDriver,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['drivers'], refetchType: 'none' }),
  })
}
