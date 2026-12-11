import React, { createContext, useCallback, useContext, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from './AuthContext'
import { homeworkService, studentService, teacherService } from '../shared/edumanage/api/services'
import { ROUTES } from '../shared/edumanage/routes'
import type { AdminPage } from '../shared/edumanage/types'

export type GlobalSearchResult = {
  id: number
  category: Exclude<AdminPage, 'dashboard'>
  title: string
  subtitle: string
  searchTerm: string
}

export type GlobalSearchResults = {
  students: GlobalSearchResult[]
  teachers: GlobalSearchResult[]
  homework: GlobalSearchResult[]
}

type GlobalSearchContextValue = {
  role: 'admin' | 'teacher' | null
  search: (query: string) => Promise<GlobalSearchResults>
  selectResult: (item: GlobalSearchResult) => void
}

const ROUTE_BY_CATEGORY: Record<GlobalSearchResult['category'], string> = {
  students: ROUTES.students,
  teachers: ROUTES.teachers,
  homework: ROUTES.homework,
}

const GlobalSearchContext = createContext<GlobalSearchContextValue | null>(null)

export function GlobalSearchProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  const navigate = useNavigate()

  const search = useCallback(
    async (rawQuery: string): Promise<GlobalSearchResults> => {
      const q = rawQuery.trim()
      if (!q || !user) {
        return { students: [], teachers: [], homework: [] }
      }

      if (user.role === 'admin') {
        const [studentsRes, teachersRes, homeworkRes] = await Promise.allSettled([
          studentService.list({ q, limit: 4 }),
          teacherService.list({ q, limit: 4 }),
          homeworkService.list({ q, limit: 4 }),
        ])

        if (
          studentsRes.status === 'rejected' &&
          teachersRes.status === 'rejected' &&
          homeworkRes.status === 'rejected'
        ) {
          throw new Error('Unable to search records right now. Please try again.')
        }

        const students: GlobalSearchResult[] =
          studentsRes.status === 'fulfilled'
            ? studentsRes.value.data.map((s) => ({
                id: s.id,
                category: 'students',
                title: `${s.firstName} ${s.lastName}`,
                subtitle: `${s.admissionNo} · ${s.className}-${s.section}`,
                searchTerm: s.admissionNo,
              }))
            : []

        const teachers: GlobalSearchResult[] =
          teachersRes.status === 'fulfilled'
            ? teachersRes.value.data.map((t) => ({
                id: t.id,
                category: 'teachers',
                title: t.name,
                subtitle: `${t.employeeId} · ${t.subject}`,
                searchTerm: t.employeeId,
              }))
            : []

        const homework: GlobalSearchResult[] =
          homeworkRes.status === 'fulfilled'
            ? homeworkRes.value.data.map((h) => ({
                id: h.id,
                category: 'homework',
                title: h.title,
                subtitle: `${h.subject} · ${h.className} · ${h.status}`,
                searchTerm: h.title,
              }))
            : []

        return { students, teachers, homework }
      }

      const hwRes = await homeworkService.list({ q, limit: 6 })
      return {
        students: [],
        teachers: [],
        homework: hwRes.data.map((h) => ({
          id: h.id,
          category: 'homework',
          title: h.title,
          subtitle: `${h.subject} · ${h.className} · ${h.status}`,
          searchTerm: h.title,
        })),
      }
    },
    [user],
  )

  const selectResult = useCallback(
    (item: GlobalSearchResult) => {
      const target = ROUTE_BY_CATEGORY[item.category]
      navigate(`${target}?q=${encodeURIComponent(item.searchTerm)}`, {
        state: { globalSearchAt: Date.now() },
      })
    },
    [navigate],
  )

  const value = useMemo<GlobalSearchContextValue>(
    () => ({
      role: user?.role ?? null,
      search,
      selectResult,
    }),
    [user?.role, search, selectResult],
  )

  return (
    <GlobalSearchContext.Provider value={value}>
      {children}
    </GlobalSearchContext.Provider>
  )
}

export function useGlobalSearch(): GlobalSearchContextValue | null {
  return useContext(GlobalSearchContext)
}
