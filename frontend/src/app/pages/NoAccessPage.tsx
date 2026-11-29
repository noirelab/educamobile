import { ShieldOff } from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import { Button } from '@/shared/ui/button'
import { Surface } from '@/shared/ui/Surface'

export function NoAccessPage() {
  const { logout } = useAuth()
  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <Surface className="flex w-full max-w-[400px] flex-col items-center gap-4 p-8 text-center">
        <ShieldOff size={32} strokeWidth={1.75} aria-hidden="true" className="text-ink-muted" />
        <h1 className="text-section font-semibold text-ink">Sem acesso</h1>
        <p className="text-body text-ink-muted">Seu perfil não tem acesso pelo site.</p>
        <Button variant="secondary" onClick={() => logout()}>
          Sair
        </Button>
      </Surface>
    </div>
  )
}
