export type Role = 'admin' | 'gestor' | 'motorista' | 'monitor' | 'responsavel' | 'escola'

export type Resource =
  | 'fleet'
  | 'trips'
  | 'alerts'
  | 'reports'
  | 'schools'
  | 'students'
  | 'stops'
  | 'routes'
  | 'vehicles'
  | 'drivers'
  | 'users'
  | 'settings'
  | 'audit'
  | 'driverArea'
  | 'guardianArea'
  | 'schoolArea'

export type Access = 'none' | 'read' | 'write'

export type Area = 'panel' | 'driver' | 'guardian' | 'school' | 'none'

const PANEL: Resource[] = [
  'fleet',
  'trips',
  'alerts',
  'reports',
  'schools',
  'students',
  'stops',
  'routes',
  'vehicles',
  'drivers',
  'users',
  'settings',
  'audit',
]

function only(grants: Partial<Record<Resource, Access>>): (resource: Resource) => Access {
  return (resource) => grants[resource] ?? 'none'
}

const panelWrite = Object.fromEntries(PANEL.map((resource) => [resource, 'write'])) as Record<Resource, Access>

const matrix: Record<Role, (resource: Resource) => Access> = {
  admin: only(panelWrite),
  gestor: only({ ...panelWrite, schools: 'read', settings: 'none', audit: 'none' }),
  motorista: only({ driverArea: 'write' }),
  monitor: only({}),
  responsavel: only({ guardianArea: 'write' }),
  escola: only({ schoolArea: 'write' }),
}

export function access(role: Role, resource: Resource): Access {
  return matrix[role](resource)
}

export function canWrite(role: Role, resource: Resource): boolean {
  return access(role, resource) === 'write'
}

const AREAS: Record<Role, Area> = {
  admin: 'panel',
  gestor: 'panel',
  motorista: 'driver',
  monitor: 'none',
  responsavel: 'guardian',
  escola: 'school',
}

const HOMES: Record<Area, string> = {
  panel: '/fleet',
  driver: '/driver',
  guardian: '/guardian',
  school: '/school',
  none: '/no-access',
}

export function areaOf(role: Role): Area {
  return AREAS[role]
}

export function homePath(role: Role): string {
  return HOMES[AREAS[role]]
}
