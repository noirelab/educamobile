import type { ReactNode } from 'react'
import { createBrowserRouter, Outlet, type RouteObject } from 'react-router-dom'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { FleetPage } from '@/features/fleet/pages/FleetPage'
import { DriverHomePage } from '@/features/driver/pages/DriverHomePage'
import { TripRunPage } from '@/features/driver/pages/TripRunPage'
import { ChildPage } from '@/features/guardian/pages/ChildPage'
import { GuardianHomePage } from '@/features/guardian/pages/GuardianHomePage'
import { InvitePage } from '@/features/guardian/pages/InvitePage'
import { NotificationsPage } from '@/features/guardian/pages/NotificationsPage'
import { ArrivalsPage } from '@/features/school/pages/ArrivalsPage'
import { AuthProvider } from '@/shared/auth/AuthProvider'
import { RequireAccess } from '@/shared/auth/RequireAccess'
import { RequireAuth } from '@/shared/auth/RequireAuth'
import type { Resource } from '@/shared/auth/permissions'
import { StudentDetailPage } from '@/features/students/pages/StudentDetailPage'
import { StudentFormPage } from '@/features/students/pages/StudentFormPage'
import { StudentListPage } from '@/features/students/pages/StudentListPage'
import { ProfilePage } from '@/features/users/pages/ProfilePage'
import { UserCreatePage } from '@/features/users/pages/UserCreatePage'
import { UserListPage } from '@/features/users/pages/UserListPage'
import { SchoolDetailPage } from '@/features/schools/pages/SchoolDetailPage'
import { SchoolFormPage } from '@/features/schools/pages/SchoolFormPage'
import { SchoolListPage } from '@/features/schools/pages/SchoolListPage'
import { StopDetailPage } from '@/features/stops/pages/StopDetailPage'
import { StopsPage } from '@/features/stops/pages/StopsPage'
import { RouteEditorPage } from '@/features/routes/pages/RouteEditorPage'
import { RoutesPage } from '@/features/routes/pages/RoutesPage'
import { VehicleDetailPage } from '@/features/vehicles/pages/VehicleDetailPage'
import { VehicleFormPage } from '@/features/vehicles/pages/VehicleFormPage'
import { VehicleListPage } from '@/features/vehicles/pages/VehicleListPage'
import { DriverDetailPage } from '@/features/drivers/pages/DriverDetailPage'
import { DriverFormPage } from '@/features/drivers/pages/DriverFormPage'
import { DriverListPage } from '@/features/drivers/pages/DriverListPage'
import { TripDetailPage } from '@/features/trips/pages/TripDetailPage'
import { TripListPage } from '@/features/trips/pages/TripListPage'
import { AlertsPage } from '@/features/alerts/pages/AlertsPage'
import { AuditPage } from '@/features/audit/pages/AuditPage'
import { ReportsPage } from '@/features/reports/pages/ReportsPage'
import { SettingsPage } from '@/features/settings/pages/SettingsPage'
import { AppShell } from './layout/AppShell'
import { MobileShell } from './layout/MobileShell'
import { HomeRedirect } from './pages/HomeRedirect'
import { NoAccessPage } from './pages/NoAccessPage'
import { ErrorBoundaryPage } from './pages/ErrorBoundaryPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { UiShowcasePage } from './pages/UiShowcasePage'

type FeatureRoute = {
  path: string
  resource: Resource
  level: 'read' | 'write'
  element: ReactNode
  layout?: 'panel' | 'mobile'
}

export const featureRoutes: FeatureRoute[] = [
  { path: '/fleet', resource: 'fleet', level: 'read', element: <FleetPage /> },
  { path: '/trips', resource: 'trips', level: 'read', element: <TripListPage /> },
  { path: '/trips/:id', resource: 'trips', level: 'read', element: <TripDetailPage /> },
  { path: '/alerts', resource: 'alerts', level: 'read', element: <AlertsPage /> },
  { path: '/vehicles', resource: 'vehicles', level: 'read', element: <VehicleListPage /> },
  { path: '/vehicles/new', resource: 'vehicles', level: 'write', element: <VehicleFormPage /> },
  { path: '/vehicles/:id', resource: 'vehicles', level: 'read', element: <VehicleDetailPage /> },
  { path: '/vehicles/:id/edit', resource: 'vehicles', level: 'write', element: <VehicleFormPage /> },
  { path: '/drivers', resource: 'drivers', level: 'read', element: <DriverListPage /> },
  { path: '/drivers/new', resource: 'drivers', level: 'write', element: <DriverFormPage /> },
  { path: '/drivers/:id', resource: 'drivers', level: 'read', element: <DriverDetailPage /> },
  { path: '/drivers/:id/edit', resource: 'drivers', level: 'write', element: <DriverFormPage /> },
  { path: '/reports', resource: 'reports', level: 'read', element: <ReportsPage /> },
  { path: '/settings', resource: 'settings', level: 'write', element: <SettingsPage /> },
  { path: '/audit', resource: 'audit', level: 'read', element: <AuditPage /> },
  { path: '/driver', resource: 'driverArea', level: 'read', element: <DriverHomePage />, layout: 'mobile' },
  { path: '/driver/trips/:id', resource: 'driverArea', level: 'read', element: <TripRunPage />, layout: 'mobile' },
  { path: '/guardian', resource: 'guardianArea', level: 'read', element: <GuardianHomePage />, layout: 'mobile' },
  { path: '/guardian/children/:id', resource: 'guardianArea', level: 'read', element: <ChildPage />, layout: 'mobile' },
  { path: '/guardian/notifications', resource: 'guardianArea', level: 'read', element: <NotificationsPage />, layout: 'mobile' },
  { path: '/school', resource: 'schoolArea', level: 'read', element: <ArrivalsPage />, layout: 'mobile' },
  { path: '/schools', resource: 'schools', level: 'read', element: <SchoolListPage /> },
  { path: '/schools/new', resource: 'schools', level: 'write', element: <SchoolFormPage /> },
  { path: '/schools/:id', resource: 'schools', level: 'read', element: <SchoolDetailPage /> },
  { path: '/schools/:id/edit', resource: 'schools', level: 'write', element: <SchoolFormPage /> },
  { path: '/students', resource: 'students', level: 'read', element: <StudentListPage /> },
  { path: '/students/new', resource: 'students', level: 'write', element: <StudentFormPage /> },
  { path: '/students/:id', resource: 'students', level: 'read', element: <StudentDetailPage /> },
  { path: '/students/:id/edit', resource: 'students', level: 'write', element: <StudentFormPage /> },
  { path: '/stops', resource: 'stops', level: 'read', element: <StopsPage /> },
  { path: '/stops/:id', resource: 'stops', level: 'read', element: <StopDetailPage /> },
  { path: '/routes', resource: 'routes', level: 'read', element: <RoutesPage /> },
  { path: '/routes/:id', resource: 'routes', level: 'read', element: <RouteEditorPage /> },
  { path: '/users', resource: 'users', level: 'read', element: <UserListPage /> },
  { path: '/users/new', resource: 'users', level: 'write', element: <UserCreatePage /> },
]

function toRouteObject(route: FeatureRoute): RouteObject {
  return {
    path: route.path,
    element: (
      <RequireAccess resource={route.resource} level={route.level}>
        {route.element}
      </RequireAccess>
    ),
  }
}

export const routes: RouteObject[] = [
  {
    element: (
      <AuthProvider>
        <Outlet />
      </AuthProvider>
    ),
    errorElement: <ErrorBoundaryPage />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/invite', element: <InvitePage /> },
      ...(import.meta.env.DEV ? [{ path: '/dev/ui', element: <UiShowcasePage /> }] : []),
      {
        element: (
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        ),
        children: [
          ...featureRoutes.filter((route) => route.layout !== 'mobile').map(toRouteObject),
          { path: '/profile', element: <ProfilePage /> },
          { path: '*', element: <NotFoundPage /> },
        ],
      },
      {
        element: (
          <RequireAuth>
            <MobileShell />
          </RequireAuth>
        ),
        children: featureRoutes.filter((route) => route.layout === 'mobile').map(toRouteObject),
      },
      {
        path: '/',
        element: (
          <RequireAuth>
            <HomeRedirect />
          </RequireAuth>
        ),
      },
      {
        path: '/no-access',
        element: (
          <RequireAuth>
            <NoAccessPage />
          </RequireAuth>
        ),
      },
    ],
  },
]

export function createAppRouter() {
  return createBrowserRouter(routes)
}
