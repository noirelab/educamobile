import { describe, expect, it } from 'vitest'
import { breadcrumbFor, visibleNav } from './nav'

describe('visibleNav', () => {
  it('lists the menu items a gestor can access', () => {
    expect(visibleNav('gestor').map((item) => item.path)).toEqual([
      '/fleet',
      '/trips',
      '/alerts',
      '/schools',
      '/students',
      '/stops',
      '/routes',
      '/vehicles',
      '/drivers',
      '/reports',
      '/users',
    ])
  })

  it('adds settings and audit for the admin', () => {
    expect(visibleNav('admin').map((item) => item.path).slice(-2)).toEqual(['/settings', '/audit'])
  })

  it.each(['motorista', 'monitor', 'responsavel', 'escola'] as const)('shows no panel menu for %s', (role) => {
    expect(visibleNav(role)).toEqual([])
  })
})

describe('breadcrumbFor', () => {
  it('labels the section of a path', () => {
    expect(breadcrumbFor('/fleet')).toEqual(['Painel da frota'])
    expect(breadcrumbFor('/students')).toEqual(['Estudantes'])
  })

  it('labels nested pages with the action or detail', () => {
    expect(breadcrumbFor('/students/new')).toEqual(['Estudantes', 'Novo'])
    expect(breadcrumbFor('/schools/1/edit')).toEqual(['Escolas', 'Detalhe', 'Editar'])
  })

  it('labels the profile page', () => {
    expect(breadcrumbFor('/profile')).toEqual(['Perfil'])
  })

  it('returns no crumbs for unknown paths', () => {
    expect(breadcrumbFor('/rota-inexistente')).toEqual([])
  })
})
