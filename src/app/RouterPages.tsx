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
import {
  dashboardService,
  studentService,
  teacherService,
  type DashboardSummary,
  type StudentPayload,
  type TeacherPayload,
} from '../shared/edumanage/api/services'
import { ROUTES } from '../shared/edumanage/routes'
import type { AdminPage, Student, Teacher } from '../shared/edumanage/types'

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

const PAGE_SIZE = 10

export function StudentsRoute() {
  const { user } = useAuth()
  const nav = useAdminNavHandlers()
  const [students, setStudents] = useState<Student[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [cls, setCls] = useState('')
  const [section, setSection] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query)
      setPage(1)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [query])

  const loadStudents = useCallback(
    async (signal?: { cancelled: boolean }) => {
      setLoading(true)
      setError(null)
      try {
        const res = await studentService.list({
          q: debouncedQuery.trim() || undefined,
          className: cls || undefined,
          section: section || undefined,
          page,
          limit: PAGE_SIZE,
        })
        if (signal?.cancelled) return
        setStudents(res.data)
        setTotal(res.total)
        setTotalPages(res.totalPages ?? Math.max(1, Math.ceil(res.total / PAGE_SIZE)))
      } catch (err) {
        if (signal?.cancelled) return
        setStudents([])
        setTotal(0)
        setTotalPages(1)
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load students. Please try again.',
        )
      } finally {
        if (!signal?.cancelled) setLoading(false)
      }
    },
    [debouncedQuery, cls, section, page],
  )

  useEffect(() => {
    const signal = { cancelled: false }
    void loadStudents(signal)
    return () => {
      signal.cancelled = true
    }
  }, [loadStudents])

  const handleClsChange = useCallback((nextCls: string) => {
    setCls(nextCls)
    setPage(1)
  }, [])

  const handleSectionChange = useCallback((nextSection: string) => {
    setSection(nextSection)
    setPage(1)
  }, [])

  const handleViewStudent = useCallback(async (student: Student) => {
    return studentService.get(student.id)
  }, [])

  const handleSaveStudent = useCallback(
    async (payload: StudentPayload, existing?: Student) => {
      const saved = existing
        ? await studentService.update(existing.id, payload)
        : await studentService.create(payload)
      if (!existing && page !== 1) {
        setPage(1)
      } else {
        await loadStudents()
      }
      return saved
    },
    [loadStudents, page],
  )

  const handleDeleteStudent = useCallback(
    async (student: Student) => {
      await studentService.remove(student.id)
      if (students.length === 1 && page > 1) {
        setPage((p) => p - 1)
      } else {
        await loadStudents()
      }
    },
    [loadStudents, page, students.length],
  )

  return (
    <Students
      liveMode
      user={user}
      students={students}
      total={total}
      page={page}
      totalPages={totalPages}
      loading={loading}
      error={error}
      onRetry={() => void loadStudents()}
      query={query}
      onQueryChange={setQuery}
      cls={cls}
      onClsChange={handleClsChange}
      section={section}
      onSectionChange={handleSectionChange}
      onPageChange={setPage}
      onViewStudent={handleViewStudent}
      onSaveStudent={handleSaveStudent}
      onDeleteStudent={handleDeleteStudent}
      {...nav}
    />
  )
}

export function TeachersRoute() {
  const { user } = useAuth()
  const nav = useAdminNavHandlers()
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [subject, setSubject] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query)
      setPage(1)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [query])

  const loadTeachers = useCallback(
    async (signal?: { cancelled: boolean }) => {
      setLoading(true)
      setError(null)
      try {
        const res = await teacherService.list({
          q: debouncedQuery.trim() || undefined,
          subject: subject || undefined,
          page,
          limit: PAGE_SIZE,
        })
        if (signal?.cancelled) return
        setTeachers(res.data)
        setTotal(res.total)
        setTotalPages(res.totalPages ?? Math.max(1, Math.ceil(res.total / PAGE_SIZE)))
      } catch (err) {
        if (signal?.cancelled) return
        setTeachers([])
        setTotal(0)
        setTotalPages(1)
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load teachers. Please try again.',
        )
      } finally {
        if (!signal?.cancelled) setLoading(false)
      }
    },
    [debouncedQuery, subject, page],
  )

  useEffect(() => {
    const signal = { cancelled: false }
    void loadTeachers(signal)
    return () => {
      signal.cancelled = true
    }
  }, [loadTeachers])

  const handleSubjectChange = useCallback((nextSubject: string) => {
    setSubject(nextSubject)
    setPage(1)
  }, [])

  const handleViewTeacher = useCallback(async (teacher: Teacher) => {
    return teacherService.get(teacher.id)
  }, [])

  const handleSaveTeacher = useCallback(
    async (payload: TeacherPayload, existing?: Teacher) => {
      const saved = existing
        ? await teacherService.update(existing.id, payload)
        : await teacherService.create(payload)
      if (!existing && page !== 1) {
        setPage(1)
      } else {
        await loadTeachers()
      }
      return saved
    },
    [loadTeachers, page],
  )

  const handleDeleteTeacher = useCallback(
    async (teacher: Teacher) => {
      await teacherService.remove(teacher.id)
      if (teachers.length === 1 && page > 1) {
        setPage((p) => p - 1)
      } else {
        await loadTeachers()
      }
    },
    [loadTeachers, page, teachers.length],
  )

  return (
    <Teachers
      liveMode
      user={user}
      teachers={teachers}
      total={total}
      page={page}
      totalPages={totalPages}
      loading={loading}
      error={error}
      onRetry={() => void loadTeachers()}
      query={query}
      onQueryChange={setQuery}
      subject={subject}
      onSubjectChange={handleSubjectChange}
      onPageChange={setPage}
      onViewTeacher={handleViewTeacher}
      onSaveTeacher={handleSaveTeacher}
      onDeleteTeacher={handleDeleteTeacher}
      {...nav}
    />
  )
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
