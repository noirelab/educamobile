import {
  Backpack,
  BellRing,
  Bus,
  FileDown,
  IdCard,
  MapPin,
  Radar,
  Route,
  School,
  ScrollText,
  Settings,
  Truck,
  UserRoundPlus,
  type LucideIcon,
} from 'lucide-react'
import { access, type Resource, type Role } from '@/shared/auth/permissions'

export type NavItem = { label: string; path: string; resource: Resource; icon: LucideIcon }

export const NAV_ITEMS: NavItem[] = [
  { label: 'Painel da frota', path: '/fleet', resource: 'fleet', icon: Radar },
  { label: 'Viagens', path: '/trips', resource: 'trips', icon: Bus },
  { label: 'Alertas', path: '/alerts', resource: 'alerts', icon: BellRing },
  { label: 'Escolas', path: '/schools', resource: 'schools', icon: School },
  { label: 'Estudantes', path: '/students', resource: 'students', icon: Backpack },
  { label: 'Paradas', path: '/stops', resource: 'stops', icon: MapPin },
  { label: 'Rotas', path: '/routes', resource: 'routes', icon: Route },
  { label: 'Veículos', path: '/vehicles', resource: 'vehicles', icon: Truck },
  { label: 'Motoristas', path: '/drivers', resource: 'drivers', icon: IdCard },
  { label: 'Relatórios', path: '/reports', resource: 'reports', icon: FileDown },
  { label: 'Usuários', path: '/users', resource: 'users', icon: UserRoundPlus },
  { label: 'Configuração', path: '/settings', resource: 'settings', icon: Settings },
  { label: 'Auditoria', path: '/audit', resource: 'audit', icon: ScrollText },
]

export const ROLE_LABELS: Record<Role, string> = {
  admin: 'Administrador',
  gestor: 'Gestor de transporte',
  motorista: 'Motorista',
  monitor: 'Monitor',
  responsavel: 'Responsável',
  escola: 'Equipe da escola',
}

export function visibleNav(role: Role): typeof NAV_ITEMS {
  return NAV_ITEMS.filter((item) => access(role, item.resource) !== 'none')
}

const SUB_PAGE_LABELS: Record<string, string> = {
  new: 'Novo',
  edit: 'Editar',
}

export function breadcrumbFor(pathname: string): string[] {
  if (pathname === '/profile') return ['Perfil']

  const section = NAV_ITEMS.find((item) => pathname === item.path || pathname.startsWith(`${item.path}/`))
  if (!section) return []

  const rest = pathname.slice(section.path.length).split('/').filter(Boolean)
  const crumbs = [section.label]
  rest.forEach((segment) => {
    crumbs.push(SUB_PAGE_LABELS[segment] ?? 'Detalhe')
  })
  return crumbs
}
