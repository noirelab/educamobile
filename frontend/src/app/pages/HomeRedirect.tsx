import { Navigate } from 'react-router-dom'
import { homePath } from '@/shared/auth/permissions'
import { useAuth } from '@/shared/auth/useAuth'

export function HomeRedirect() {
  const { role } = useAuth()
  if (!role) return null
  return <Navigate to={homePath(role)} replace />
}
