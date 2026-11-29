import { describe, expect, it } from 'vitest'
import { access, areaOf, canWrite, homePath, type Role } from './permissions'

const ROLES: Role[] = ['admin', 'gestor', 'motorista', 'monitor', 'responsavel', 'escola']

describe('permissions', () => {
  it('sends each role to its own home', () => {
    expect(ROLES.map(homePath)).toEqual(['/fleet', '/fleet', '/driver', '/no-access', '/guardian', '/school'])
  })

  it('maps roles to areas', () => {
    expect(ROLES.map(areaOf)).toEqual(['panel', 'panel', 'driver', 'none', 'guardian', 'school'])
  })

  it('gives the admin write on every panel resource', () => {
    expect(access('admin', 'vehicles')).toBe('write')
    expect(access('admin', 'audit')).toBe('write')
    expect(access('admin', 'settings')).toBe('write')
  })

  it('limits the gestor', () => {
    expect(access('gestor', 'schools')).toBe('read')
    expect(access('gestor', 'trips')).toBe('write')
    expect(access('gestor', 'settings')).toBe('none')
    expect(access('gestor', 'audit')).toBe('none')
  })

  it('keeps each mobile area to its own role', () => {
    expect(access('motorista', 'vehicles')).toBe('none')
    expect(access('motorista', 'driverArea')).toBe('write')
    expect(access('motorista', 'guardianArea')).toBe('none')
    expect(access('responsavel', 'guardianArea')).toBe('write')
    expect(access('escola', 'schoolArea')).toBe('write')
    expect(access('admin', 'driverArea')).toBe('none')
    expect(ROLES.filter((role) => access(role, 'fleet') !== 'none')).toEqual(['admin', 'gestor'])
  })

  it('canWrite is true only for write', () => {
    expect(canWrite('gestor', 'schools')).toBe(false)
    expect(canWrite('gestor', 'students')).toBe(true)
  })
})
