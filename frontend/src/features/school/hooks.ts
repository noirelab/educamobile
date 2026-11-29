import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { confirmReceipt, listArrivals } from './api'

export function useArrivals() {
  return useQuery({ queryKey: ['school', 'arrivals'], queryFn: listArrivals, refetchInterval: 30_000, refetchOnWindowFocus: true })
}

export function useConfirmReceipt() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ tripId, ids }: { tripId: number; ids: number[] }) => confirmReceipt(tripId, ids),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['school', 'arrivals'] }),
  })
}
