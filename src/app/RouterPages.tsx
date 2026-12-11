import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import AdminLogin from '../tfBPyc9XgTgifqfUUiPJbP.frame'
import Dashboard from '../xfFWYcbg9ym8951Asc8AXV.frame'
import Students from '../w6qPZQScFaDirkDnEqbkpm.frame'
import Teachers from '../taDBizcwKEEmEVyiEx3Mb9.frame'
import HomeworkPage, { type Tab as HomeworkTab } from '../e2P8scywidPcBY18aeeuT9.frame'
import type { HomeworkValues } from '../e2P8scywidPcBY18aeeuT9.frame/components/HomeworkForm'
import ParentPortal from '../mQaDmA9yydHujicUhwdf6R.frame'
import { useAuth } from '../context/AuthContext'
import { ApiError } from '../shared/edumanage/api/client'
import {
  dashboardService,
  homeworkService,
  parentHomeworkService,
  studentService,
  teacherService,
  type ApiHomework,
  type DashboardSummary,
  type HomeworkPayload,
  type ParentHomework,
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

function useRouteSearchSync(onResetPage: () => void) {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const urlQuery = searchParams.get('q') ?? ''
  const globalSearchAt = (location.state as { globalSearchAt?: number } | null)?.globalSearchAt
  const [query, setQuery] = useState(urlQuery)
  const [debouncedQuery, setDebouncedQuery] = useState(urlQuery)

  useEffect(() => {
    if (urlQuery) {
      setQuery(urlQuery)
      setDebouncedQuery(urlQuery)
      onResetPage()
    }
  }, [urlQuery, globalSearchAt, onResetPage])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query)
      onResetPage()
    }, 250)
    return () => window.clearTimeout(timer)
  }, [query, onResetPage])

  return { query, setQuery, debouncedQuery }
}

export function StudentsRoute() {
  const { user } = useAuth()
  const nav = useAdminNavHandlers()
  const [students, setStudents] = useState<Student[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const resetPage = useCallback(() => setPage(1), [])
  const { query, setQuery, debouncedQuery } = useRouteSearchSync(resetPage)
  const [cls, setCls] = useState('')
  const [section, setSection] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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
  const resetPage = useCallback(() => setPage(1), [])
  const { query, setQuery, debouncedQuery } = useRouteSearchSync(resetPage)
  const [subject, setSubject] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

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
  const { user } = useAuth()
  const nav = useAdminNavHandlers()
  const [items, setItems] = useState<ApiHomework[]>([])
  const [teachers, setTeachers] = useState<Pick<Teacher, 'id' | 'employeeId' | 'name' | 'subject'>[]>([])
  const [defaultTeacherId, setDefaultTeacherId] = useState<number | null>(null)
  const [teachersLoading, setTeachersLoading] = useState(false)
  const [teachersNotice, setTeachersNotice] = useState<string | null>(null)
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [tab, setTab] = useState<HomeworkTab>('all')
  const resetPage = useCallback(() => setPage(1), [])
  const { query, setQuery, debouncedQuery } = useRouteSearchSync(resetPage)
  const [subject, setSubject] = useState('')
  const [cls, setCls] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadHomework = useCallback(
    async (signal?: { cancelled: boolean }) => {
      setLoading(true)
      setError(null)
      try {
        const res = await homeworkService.list({
          status: tab === 'all' ? undefined : tab,
          subject: subject || undefined,
          className: cls || undefined,
          q: debouncedQuery.trim() || undefined,
          page,
          limit: PAGE_SIZE,
        })
        if (signal?.cancelled) return
        setItems(res.data)
        setTotal(res.total)
        setTotalPages(res.totalPages ?? Math.max(1, Math.ceil(res.total / PAGE_SIZE)))
      } catch (err) {
        if (signal?.cancelled) return
        setItems([])
        setTotal(0)
        setTotalPages(1)
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load homework. Please try again.',
        )
      } finally {
        if (!signal?.cancelled) setLoading(false)
      }
    },
    [tab, subject, cls, debouncedQuery, page],
  )

  useEffect(() => {
    const signal = { cancelled: false }
    void loadHomework(signal)
    return () => {
      signal.cancelled = true
    }
  }, [loadHomework])

  useEffect(() => {
    const signal = { cancelled: false }
    setTeachersLoading(true)
    setTeachersNotice(null)
    homeworkService
      .teachers()
      .then((res) => {
        if (!signal.cancelled) {
          setTeachers(res.data)
          setDefaultTeacherId(res.selfTeacherId)
        }
      })
      .catch((err) => {
        if (!signal.cancelled) {
          setTeachers([])
          setDefaultTeacherId(null)
          setTeachersNotice(
            err instanceof ApiError ? err.message : 'Unable to load teacher list.',
          )
        }
      })
      .finally(() => {
        if (!signal.cancelled) setTeachersLoading(false)
      })

    return () => {
      signal.cancelled = true
    }
  }, [user?.id])

  const handleTabChange = useCallback((nextTab: HomeworkTab) => {
    setTab(nextTab)
    setPage(1)
  }, [])

  const handleSubjectChange = useCallback((nextSubject: string) => {
    setSubject(nextSubject)
    setPage(1)
  }, [])

  const handleClsChange = useCallback((nextCls: string) => {
    setCls(nextCls)
    setPage(1)
  }, [])

  const handleViewHomework = useCallback(async (id: number) => {
    return homeworkService.get(id)
  }, [])

  const handleSaveHomework = useCallback(
    async (values: HomeworkValues, publishNow: boolean, existing?: ApiHomework) => {
      const payload: HomeworkPayload = {
        title: values.title,
        description: values.description,
        subject: values.subject,
        className: values.className,
        dueDate: values.dueDate,
        teacherId: values.teacherId as number,
        ...(existing ? {} : { status: 'draft' }),
      }

      let current: ApiHomework = existing
        ? await homeworkService.update(existing.id, payload)
        : await homeworkService.create(payload)

      let uploadError: string | undefined

      try {
        for (const attachmentId of values.removedAttachmentIds ?? []) {
          current = await homeworkService.removeAttachment(current.id, attachmentId)
        }
        for (const att of values.attachments) {
          if (att.file) {
            current = await homeworkService.uploadAttachment(current.id, att.file)
          }
        }
        if (publishNow && current.status !== 'published') {
          current = await homeworkService.publish(current.id)
        }
      } catch (err) {
        uploadError = err instanceof ApiError ? err.message : 'Attachment upload failed.'
      }

      if (!existing && page !== 1) {
        setPage(1)
      } else {
        await loadHomework()
      }

      return { saved: current, uploadError }
    },
    [loadHomework, page],
  )

  const handlePublishHomework = useCallback(
    async (id: number) => {
      const published = await homeworkService.publish(id)
      await loadHomework()
      return published
    },
    [loadHomework],
  )

  const handleDeleteHomework = useCallback(
    async (id: number) => {
      await homeworkService.remove(id)
      if (items.length === 1 && page > 1) {
        setPage((p) => p - 1)
      } else {
        await loadHomework()
      }
    },
    [items.length, loadHomework, page],
  )

  return (
    <HomeworkPage
      liveMode
      user={user}
      homework={items}
      teachers={teachers}
      defaultTeacherId={defaultTeacherId}
      teachersLoading={teachersLoading}
      teachersNotice={teachersNotice}
      total={total}
      page={page}
      totalPages={totalPages}
      loading={loading}
      error={error}
      onRetry={() => void loadHomework()}
      tab={tab}
      onTabChange={handleTabChange}
      query={query}
      onQueryChange={setQuery}
      subject={subject}
      onSubjectChange={handleSubjectChange}
      cls={cls}
      onClsChange={handleClsChange}
      onPageChange={setPage}
      onViewHomework={handleViewHomework}
      onSaveHomework={handleSaveHomework}
      onPublishHomework={handlePublishHomework}
      onDeleteHomework={handleDeleteHomework}
      {...nav}
    />
  )
}

export function ParentPortalRoute() {
  const navigate = useNavigate()
  const { id } = useParams<{ id?: string }>()
  const parsedRouteId = useMemo(() => {
    if (!id) return null
    const n = Number.parseInt(id, 10)
    return Number.isInteger(n) && n > 0 && String(n) === id ? n : NaN
  }, [id])

  const [items, setItems] = useState<ParentHomework[]>([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [subject, setSubject] = useState('')
  const [cls, setCls] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedDetail, setSelectedDetail] = useState<ParentHomework | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(query)
      setPage(1)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [query])

  const loadList = useCallback(
    async (signal?: { cancelled: boolean }) => {
      setLoading(true)
      setError(null)
      try {
        const res = await parentHomeworkService.list({
          q: debouncedQuery.trim() || undefined,
          subject: subject || undefined,
          className: cls || undefined,
          page,
          limit: PAGE_SIZE,
        })
        if (signal?.cancelled) return
        setItems(res.data)
        setTotal(res.total)
        setTotalPages(res.totalPages ?? Math.max(1, Math.ceil(res.total / PAGE_SIZE)))
      } catch (err) {
        if (signal?.cancelled) return
        setItems([])
        setTotal(0)
        setTotalPages(1)
        setError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load published homework. Please try again.',
        )
      } finally {
        if (!signal?.cancelled) setLoading(false)
      }
    },
    [debouncedQuery, subject, cls, page],
  )

  useEffect(() => {
    const signal = { cancelled: false }
    void loadList(signal)
    return () => {
      signal.cancelled = true
    }
  }, [loadList])

  const activeDetailId =
    parsedRouteId !== null
      ? parsedRouteId
      : items.length > 0
        ? items[0].id
        : null

  const loadDetail = useCallback(
    async (targetId: number | null, signal?: { cancelled: boolean }) => {
      if (targetId === null) {
        setSelectedDetail(null)
        setDetailError(null)
        setDetailLoading(false)
        return
      }
      if (Number.isNaN(targetId)) {
        setSelectedDetail(null)
        setDetailLoading(false)
        setDetailError('Invalid homework ID.')
        return
      }

      setDetailLoading(true)
      setDetailError(null)
      try {
        const hw = await parentHomeworkService.get(targetId)
        if (signal?.cancelled) return
        setSelectedDetail(hw)
      } catch (err) {
        if (signal?.cancelled) return
        setSelectedDetail(null)
        setDetailError(
          err instanceof ApiError
            ? err.message
            : 'Unable to load homework details.',
        )
      } finally {
        if (!signal?.cancelled) setDetailLoading(false)
      }
    },
    [],
  )

  useEffect(() => {
    const signal = { cancelled: false }
    void loadDetail(activeDetailId, signal)
    return () => {
      signal.cancelled = true
    }
  }, [activeDetailId, loadDetail])

  const handleSubjectChange = useCallback((nextSubject: string) => {
    setSubject(nextSubject)
    setPage(1)
  }, [])

  const handleClsChange = useCallback((nextCls: string) => {
    setCls(nextCls)
    setPage(1)
  }, [])

  const handleSelectHomework = useCallback(
    (hwId: number) => {
      navigate(ROUTES.parentHomework.replace(':id', String(hwId)))
    },
    [navigate],
  )

  const handleClearSelection = useCallback(() => {
    navigate(ROUTES.parentPortal)
  }, [navigate])

  return (
    <ParentPortal
      liveMode
      homework={items}
      total={total}
      page={page}
      totalPages={totalPages}
      loading={loading}
      error={error}
      onRetry={() => void loadList()}
      query={query}
      onQueryChange={setQuery}
      subject={subject}
      onSubjectChange={handleSubjectChange}
      cls={cls}
      onClsChange={handleClsChange}
      onPageChange={setPage}
      selectedId={parsedRouteId !== null && !Number.isNaN(parsedRouteId) ? parsedRouteId : null}
      selectedDetail={selectedDetail}
      detailLoading={detailLoading}
      detailError={detailError}
      onRetryDetail={() => void loadDetail(activeDetailId)}
      onSelectHomework={handleSelectHomework}
      onClearSelection={handleClearSelection}
      onExit={() => navigate(ROUTES.login)}
    />
  )
}
