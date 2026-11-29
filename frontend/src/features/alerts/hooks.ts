import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useChannel } from '@/shared/realtime/useChannel'
import { actOnAlert, listAlerts } from './api'

export function useAlerts(openOnly: boolean, severidade: string) {
  const queryClient = useQueryClient()
  useChannel('frota', (message) => {
    if (message.tipo === 'alerta') void queryClient.invalidateQueries({ queryKey: ['alerts'] })
  })
  return useQuery({ queryKey: ['alerts', openOnly, severidade], queryFn: () => listAlerts(openOnly, severidade) })
}

export function useAlertAction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, action }: { id: number; action: 'reconhecer' | 'resolver' }) => actOnAlert(id, action),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['alerts'] }),
  })
}
