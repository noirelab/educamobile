import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { components } from '@/shared/api/schema'
import {
  cancelTrip,
  correctTrip,
  generateTrips,
  getTrip,
  getTripEvents,
  getTripList,
  getTripLive,
  getTripPath,
  listDriverOptions,
  listRouteNames,
  listTrips,
  listVehicleOptions,
  updateCrew,
} from './api'

type S = components['schemas']

export function useTrips(data: string) {
  return useQuery({ queryKey: ['trips', 'list', data], queryFn: () => listTrips(data) })
}

export function useGenerateTrips() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: generateTrips,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['trips', 'list'] }),
  })
}

export function useRouteNames() {
  const query = useQuery({ queryKey: ['trips', 'route-names'], queryFn: listRouteNames, staleTime: 60_000 })
  return new Map((query.data ?? []).map((route) => [route.id, route.nome]))
}

export function useTrip(id: number) {
  return useQuery({ queryKey: ['trips', 'detail', id], queryFn: () => getTrip(id) })
}

export function useTripList(id: number) {
  return useQuery({ queryKey: ['trips', 'detail', id, 'list'], queryFn: () => getTripList(id) })
}

export function useTripEvents(id: number) {
  return useQuery({ queryKey: ['trips', 'detail', id, 'events'], queryFn: () => getTripEvents(id) })
}

export function useTripMap(id: number, enabled: boolean) {
  const path = useQuery({ queryKey: ['trips', 'detail', id, 'path'], queryFn: () => getTripPath(id), enabled })
  const live = useQuery({ queryKey: ['trips', 'detail', id, 'live'], queryFn: () => getTripLive(id), enabled })
  return { path, live }
}

function useTripMutation<T, R>(fn: (body: T) => Promise<R>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['trips'] }),
  })
}

export function useCancelTrip(id: number) {
  return useTripMutation((motivo: string) => cancelTrip(id, motivo))
}

export function useCorrectTrip(id: number) {
  return useTripMutation((body: S['Correcao']) => correctTrip(id, body))
}

export function useUpdateCrew(id: number) {
  return useTripMutation((body: S['Escala']) => updateCrew(id, body))
}

export function useCrewOptions(enabled: boolean) {
  const vehicles = useQuery({ queryKey: ['trips', 'vehicle-options'], queryFn: listVehicleOptions, enabled })
  const drivers = useQuery({ queryKey: ['trips', 'driver-options'], queryFn: listDriverOptions, enabled })
  return { vehicles, drivers }
}
