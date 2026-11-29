import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { components } from '@/shared/api/schema'
import {
  createInvite,
  createStudent,
  deletePhoto,
  deleteStudent,
  getPhotoUrl,
  getStudent,
  listGuardianLinks,
  listGuardianUsers,
  listSchoolOptions,
  listStopOptions,
  listStudents,
  removeGuardianLink,
  updateStudent,
  uploadPhoto,
} from './api'

type EstudanteCriar = components['schemas']['EstudanteCriar']
type ConviteCriar = components['schemas']['ConviteCriar']

type PageParams = { limit: number; offset: number }

export function useStudents(pager: PageParams, q = '') {
  return useQuery({
    queryKey: ['students', 'list', pager.limit, pager.offset, q],
    queryFn: () => listStudents({ limit: pager.limit, offset: pager.offset, q }),
    placeholderData: keepPreviousData,
  })
}

export function useStudent(id: number) {
  return useQuery({
    queryKey: ['students', 'detail', id],
    queryFn: () => getStudent(id),
  })
}

export function useSchoolOptions() {
  return useQuery({ queryKey: ['students', 'school-options'], queryFn: listSchoolOptions })
}

export function useStopOptions(enabled = true) {
  return useQuery({
    queryKey: ['students', 'stop-options'],
    queryFn: () => listStopOptions(),
    enabled,
  })
}

export function useSaveStudent(id?: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: EstudanteCriar) => (id === undefined ? createStudent(body) : updateStudent(id, body)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['students'] }),
  })
}

export function useDeleteStudent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteStudent(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['students'] }),
  })
}

export function useGuardians(studentId: number) {
  const links = useQuery({
    queryKey: ['students', 'guardians', studentId],
    queryFn: () => listGuardianLinks(studentId),
  })
  const users = useQuery({
    queryKey: ['students', 'guardian-users'],
    queryFn: listGuardianUsers,
    enabled: (links.data?.length ?? 0) > 0,
  })
  return { links, users }
}

export function useRemoveGuardian(studentId: number) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (guardianId: number) => removeGuardianLink(studentId, guardianId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['students', 'guardians', studentId] }),
  })
}

export function useCreateInvite() {
  return useMutation({ mutationFn: (body: ConviteCriar) => createInvite(body) })
}

export function usePhotoUrl(studentId: number, enabled: boolean) {
  return useQuery({
    queryKey: ['students', 'photo', studentId],
    queryFn: () => getPhotoUrl(studentId),
    enabled,
    staleTime: 60_000,
  })
}

export function usePhotoMutations(studentId: number) {
  const queryClient = useQueryClient()
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['students'] })
  return {
    upload: useMutation({ mutationFn: (file: File) => uploadPhoto(studentId, file), onSuccess: refresh }),
    remove: useMutation({ mutationFn: () => deletePhoto(studentId), onSuccess: refresh }),
  }
}
