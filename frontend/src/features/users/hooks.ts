import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { meRequest } from '@/features/auth/api'
import type { components } from '@/shared/api/schema'
import { changePassword, createUser, listSchoolOptions, listSessions, listUsers, revokeSession, setUserActive } from './api'

type UsuarioCriar = components['schemas']['UsuarioCriar']

export function useMe() {
  return useQuery({
    queryKey: ['users', 'me'],
    queryFn: meRequest,
  })
}

export function useCreateUser() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: UsuarioCriar) => createUser(body),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users'], refetchType: 'none' }),
  })
}

export function useChangePassword() {
  return useMutation({ mutationFn: changePassword })
}

export function useUsers(pager: { limit: number; offset: number }, perfil: string) {
  return useQuery({
    queryKey: ['users', 'list', pager.limit, pager.offset, perfil],
    queryFn: () => listUsers({ limit: pager.limit, offset: pager.offset, perfil }),
    placeholderData: keepPreviousData,
  })
}

export function useSetUserActive() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, active }: { id: number; active: boolean }) => setUserActive(id, active),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users', 'list'] }),
  })
}

export function useSessions() {
  return useQuery({ queryKey: ['users', 'sessions'], queryFn: listSessions })
}

export function useRevokeSession() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: revokeSession,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['users', 'sessions'] }),
  })
}

export function useSchoolOptions(enabled: boolean) {
  return useQuery({ queryKey: ['users', 'school-options'], queryFn: listSchoolOptions, enabled })
}
