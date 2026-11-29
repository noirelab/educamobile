import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { components } from '@/shared/api/schema'
import {
  acceptConsent,
  acceptInvite,
  createAbsence,
  deleteAbsence,
  getChild,
  getChildToday,
  listAbsences,
  listChildren,
  listNotifications,
  markRead,
} from './api'
import { TERM_VERSION } from './schemas'

type S = components['schemas']

export function useAcceptInvite() {
  return useMutation({ mutationFn: acceptInvite })
}

export function useChildren() {
  return useQuery({ queryKey: ['guardian', 'children'], queryFn: listChildren })
}

export function useAcceptConsent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => acceptConsent(id, TERM_VERSION),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['guardian', 'children'] }),
  })
}

export function useChild(id: number) {
  return useQuery({ queryKey: ['guardian', 'child', id], queryFn: () => getChild(id) })
}

export function useChildToday(id: number) {
  return useQuery({ queryKey: ['guardian', 'today', id], queryFn: () => getChildToday(id), refetchInterval: 60_000 })
}

export function useAbsences() {
  return useQuery({ queryKey: ['guardian', 'absences'], queryFn: listAbsences })
}

export function useAbsenceMutations() {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['guardian'] })
  return {
    create: useMutation({ mutationFn: (body: S['AusenciaCriar']) => createAbsence(body), onSuccess: refresh }),
    remove: useMutation({ mutationFn: deleteAbsence, onSuccess: refresh }),
  }
}

export function useNotifications() {
  return useQuery({ queryKey: ['guardian', 'notifications'], queryFn: listNotifications, refetchInterval: 60_000 })
}

export function useMarkRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: markRead,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['guardian', 'notifications'] }),
  })
}
