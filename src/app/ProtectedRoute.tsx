import React from 'react'
import { Loader2, ShieldAlert } from 'lucide-react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { ROUTES } from '../shared/edumanage/routes'
import type { UserRole } from '../shared/edumanage/api/services'

type ProtectedRouteProps = {
  allowedRoles?: UserRole[]
  children: React.ReactNode
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const { user, status, logout } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-canvas font-sans text-sm text-muted">
        <span className="inline-flex items-center gap-2.5">
          <Loader2 className="size-4 animate-spin text-brand-600" />
          Verifying session…
        </span>
      </div>
    )
  }

  if (!user) {
    return <Navigate to={ROUTES.login} replace state={{ from: location.pathname }} />
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-canvas px-4 font-sans text-ink">
        <div className="w-full max-w-md rounded-xl border border-line bg-surface p-6 text-center shadow-sm">
          <span className="mx-auto grid size-11 place-items-center rounded-full bg-danger-bg text-danger">
            <ShieldAlert className="size-5" />
          </span>
          <h1 className="mt-4 text-lg font-semibold">Access restricted</h1>
          <p className="mt-1.5 text-sm text-muted">
            Your account role ({user.role}) does not have permission to open this page.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              to={ROUTES.dashboard}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-brand-600 px-4 text-sm font-medium text-white transition-colors hover:bg-brand-700"
            >
              Back to Dashboard
            </Link>
            <button
              type="button"
              onClick={logout}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-line bg-surface px-4 text-sm font-medium text-ink-2 transition-colors hover:bg-canvas"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    )
  }

  return <>{children}</>
}
