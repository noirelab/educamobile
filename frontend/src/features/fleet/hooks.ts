import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useChannel } from '@/shared/realtime/useChannel'
import { getFleet, listOpenAlerts } from './api'

export function useFleet() {
  const queryClient = useQueryClient()
  const fleet = useQuery({ queryKey: ['fleet'], queryFn: getFleet, refetchInterval: 60_000 })
  const alerts = useQuery({ queryKey: ['fleet', 'alerts'], queryFn: listOpenAlerts })
  const live = useChannel('frota', () => {
    void queryClient.invalidateQueries({ queryKey: ['fleet'] })
  })
  return { fleet, alerts, live }
}
