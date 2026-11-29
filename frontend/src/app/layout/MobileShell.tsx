import { Outlet, useLocation } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { useAuth } from '@/shared/auth/useAuth'
import { Button } from '@/shared/ui/button'

export function MobileShell() {
  const { user, logout } = useAuth()
  const location = useLocation()

  if (!user) return null

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-40 border-b border-line bg-surface">
        <div className="mx-auto flex h-14 max-w-[560px] items-center justify-between gap-3 px-4">
          <span className="text-[17px] font-bold text-ink">EducaMobile</span>
          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-label text-ink-muted">{user.nome.split(' ')[0]}</span>
            <Button variant="ghost" aria-label="Sair" onClick={() => logout()}>
              <LogOut strokeWidth={1.75} aria-hidden="true" />
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[560px] flex-col gap-4 px-4 py-5">
        <div key={location.pathname} className="page-enter flex flex-col gap-4">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
