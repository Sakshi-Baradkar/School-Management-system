// REST services for the Node.js + Express + MySQL backend.
import { request, setToken } from './client'
import type { Homework, Student, Teacher } from '../types'

export type UserRole = 'admin' | 'teacher'

export type AuthUser = {
  id: number
  name: string
  email: string
  role: UserRole
}

export const authService = {
  async login(email: string, password: string, remember: boolean): Promise<AuthUser> {
    const res = await request<{ token: string; user: AuthUser }>('/auth/login', {
      method: 'POST',
      json: { email, password },
    })
    setToken(res.token, remember)
    return res.user
  },
  logout() {
    setToken(null)
  },
  me: () => request<AuthUser>('/auth/me'),
}

type ListQuery = Record<string, string | number | undefined>
const qs = (q: ListQuery = {}) => {
  const p = new URLSearchParams()
  Object.entries(q).forEach(([k, v]) => v !== undefined && v !== '' && p.set(k, String(v)))
  const s = p.toString()
  return s ? `?${s}` : ''
}

function crud<T extends { id: number }>(base: string) {
  return {
    list: (q?: ListQuery) =>
      request<{ data: T[]; total: number; page?: number; limit?: number; totalPages?: number }>(
        `${base}${qs(q)}`,
      ),
    get: (id: number) => request<T>(`${base}/${id}`),
    create: (body: Omit<T, 'id'>) => request<T>(base, { method: 'POST', json: body }),
    update: (id: number, body: Partial<T>) => request<T>(`${base}/${id}`, { method: 'PUT', json: body }),
    remove: (id: number) => request<void>(`${base}/${id}`, { method: 'DELETE' }),
  }
}

export const studentService = crud<Student>('/students')
export const teacherService = crud<Teacher>('/teachers')

export const homeworkService = {
  ...crud<Homework>('/homework'),
  publish: (id: number) => request<Homework>(`/homework/${id}/publish`, { method: 'PATCH' }),
  uploadAttachment: (id: number, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return request<Homework>(`/homework/${id}/attachments`, { method: 'POST', body: form })
  },
  removeAttachment: (homeworkId: number, attachmentId: number) =>
    request<Homework>(`/homework/${homeworkId}/attachments/${attachmentId}`, { method: 'DELETE' }),
}

export const dashboardService = {
  summary: () =>
    request<{
      totalStudents: number
      totalTeachers: number
      totalHomework: number
      publishedHomeworkCount: number
      draftHomeworkCount: number
      recentStudents: Student[]
      recentHomework: Homework[]
      studentDistributionByClass: { className: string; count: number }[]
      homeworkDistributionByWeek: { weekStart: string; label: string; count: number }[]
    }>('/dashboard/summary'),
}

/** Parent portal — read-only, published homework only. */
export const parentService = {
  homework: (q?: ListQuery) =>
    request<{ data: Homework[]; total: number; page?: number; limit?: number; totalPages?: number }>(
      `/parent/homework${qs(q)}`,
    ),
  getHomework: (id: number) => request<Homework>(`/parent/homework/${id}`),
  attachmentStreamUrl: (attachmentId: number) => `/api/parent/attachments/${attachmentId}`,
}
