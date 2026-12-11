import React, { useCallback, useEffect, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import AdminLogin from '../tfBPyc9XgTgifqfUUiPJbP.frame'
import Dashboard from '../xfFWYcbg9ym8951Asc8AXV.frame'
import Students from '../w6qPZQScFaDirkDnEqbkpm.frame'
import Teachers from '../taDBizcwKEEmEVyiEx3Mb9.frame'
import HomeworkPage from '../e2P8scywidPcBY18aeeuT9.frame'
import ParentPortal from '../mQaDmA9yydHujicUhwdf6R.frame'
import { useAuth } from '../context/AuthContext'
import { ApiError } from '../shared/edumanage/api/client'
import { dashboardService, type DashboardSummary } from '../shared/edumanage/api/services'
import { ROUTES } from '../shared/edumanage/routes'
import type { AdminPage } from '../shared/edumanage/types'

const ADMIN_ROUTE_BY_PAGE: Record<AdminPage, string> = {
  dashboard: ROUTES.dashboard,
  students: ROUTES.students,
  teachers: ROUTES.teachers,
  homework: ROUTES.homework,
}

function useAdminNavHandlers() {
  const navigate = useNavigate()
  const { logout } = useAuth()

  const onNavigate = useCallback(
    (page: AdminPage) => {
      navigate(ADMIN_ROUTE_BY_PAGE[page])
    },
    [navigate],
  )

  const onLogout = useCallback(() => {
    logout()
    navigate(ROUTES.login, { replace: true })
  }, [logout, navigate])

  const onParentPortal = useCallback(() => {
    navigate(ROUTES.parentPortal)
  }, [navigate])

  return { onNavigate, onLogout, onParentPortal }
}

export function AdminLoginRoute() {
  const { isAuthenticated, status, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [loginState, setLoginState] = useState<'default' | 'submitting' | 'error'>('default')

  const from = (location.state as { from?: string } | null)?.from
  const redirectTarget = from && from.startsWith('/admin') && from !== ROUTES.login ? from : ROUTES.dashboard

  if (status === 'authenticated' && isAuthenticated) {
    return <Navigate to={redirectTarget} replace />
  }

  async function handleSubmit(values: { email: string; password: string; remember: boolean }) {
    setLoginState('submitting')
    try {
      await login(values.email, values.password, values.remember)
      navigate(redirectTarget, { replace: true })
    } catch {
      setLoginState('error')
    }
  }

  return (
    <AdminLogin
      state={loginState}
      onSubmit={handleSubmit}
      onParentPortal={() => navigate(ROUTES.parentPortal)}
    />
  )
}

export function DashboardRoute() {
  const { user } = useAuth()
  const nav = useAdminNavHandlers()
  const [summary, setSummary] = useState<DashboardSummary | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadSummary = useCallback(async (signal?: { cancelled: boolean }) => {
    setLoading(true)
    setError(null)
    try {
      const data = await dashboardService.summary()
      if (signal?.cancelled) return
      setSummary(data)
    } catch (err) {
      if (signal?.cancelled) return
      setSummary(null)
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to load dashboard summary. Please try again.',
      )
    } finally {
      if (!signal?.cancelled) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const signal = { cancelled: false }
    void loadSummary(signal)
    return () => {
      signal.cancelled = true
    }
  }, [loadSummary])

  return (
    <Dashboard
      liveMode
      state={loading ? 'loading' : 'default'}
      summary={summary}
      error={error}
      onRetry={() => void loadSummary()}
      user={user}
      adminName={user?.name}
      {...nav}
    />
  )
}

export function StudentsRoute() {
  const nav = useAdminNavHandlers()
  return <Students {...nav} />
}

export function TeachersRoute() {
  const nav = useAdminNavHandlers()
  return <Teachers {...nav} />
}

export function HomeworkRoute() {
  const nav = useAdminNavHandlers()
  return <HomeworkPage {...nav} />
}

export function ParentPortalRoute() {
  const navigate = useNavigate()
  const { id } = useParams<{ id?: string }>()
  return <ParentPortal openDetail={Boolean(id)} onExit={() => navigate(ROUTES.login)} />
}
