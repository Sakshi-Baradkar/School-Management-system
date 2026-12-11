import React from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { GlobalSearchProvider } from './context/GlobalSearchContext'
import { ProtectedRoute } from './app/ProtectedRoute'
import {
  AdminLoginRoute,
  DashboardRoute,
  HomeworkRoute,
  ParentPortalRoute,
  StudentsRoute,
  TeachersRoute,
} from './app/RouterPages'
import { ROUTES } from './shared/edumanage/routes'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <GlobalSearchProvider>
          <Routes>
            <Route path="/" element={<Navigate to={ROUTES.login} replace />} />
            <Route path={ROUTES.login} element={<AdminLoginRoute />} />

            <Route
              path={ROUTES.dashboard}
              element={
                <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                  <DashboardRoute />
                </ProtectedRoute>
              }
            />
            <Route
              path={ROUTES.students}
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <StudentsRoute />
                </ProtectedRoute>
              }
            />
            <Route
              path={ROUTES.teachers}
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <TeachersRoute />
                </ProtectedRoute>
              }
            />
            <Route
              path={ROUTES.homework}
              element={
                <ProtectedRoute allowedRoles={['admin', 'teacher']}>
                  <HomeworkRoute />
                </ProtectedRoute>
              }
            />

            <Route path={ROUTES.parentPortal} element={<ParentPortalRoute />} />
            <Route path={ROUTES.parentHomework} element={<ParentPortalRoute />} />
            <Route path="*" element={<Navigate to={ROUTES.login} replace />} />
          </Routes>
        </GlobalSearchProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
