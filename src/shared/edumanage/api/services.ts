// REST services for the Node.js + Express + MySQL backend.
import { request, setToken } from './client'
import type { AttachmentKind, Homework, HomeworkStatus, Student, Teacher } from '../types'

export type UserRole = 'admin' | 'teacher'

export type AuthUser = {
  id: number
  name: string
  email: string
  role: UserRole
}

export type ApiHomeworkAttachment = {
  id: number
  homeworkId: number
  originalName: string
  mimeType: string
  kind: AttachmentKind
  sizeBytes: number
  streamUrl: string
  createdAt: string
}

export type ApiHomework = {
  id: number
  title: string
  description: string
  subject: string
  className: string
  dueDate: string
  status: Extract<HomeworkStatus, 'draft' | 'published'>
  isOverdue: boolean
  teacherId: number | null
  teacher: { id: number; employeeId: string; name: string; subject: string } | null
  createdBy: number
  attachments: ApiHomeworkAttachment[]
  createdAt: string
  updatedAt: string
}

export type DashboardHomeworkAttachment = ApiHomeworkAttachment
export type DashboardHomeworkItem = ApiHomework

export type HomeworkPayload = {
  title: string
  description: string
  subject: string
  className: string
  dueDate: string
  status?: 'draft' | 'published'
  teacherId: number
}

export type DashboardSummary = {
  totalStudents: number
  totalTeachers: number
  totalHomework: number
  publishedHomeworkCount: number
  draftHomeworkCount: number
  recentStudents: Student[]
  recentHomework: DashboardHomeworkItem[]
  studentDistributionByClass: { className: string; count: number }[]
  homeworkDistributionByWeek: { weekStart: string; label: string; count: number }[]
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

export type StudentPayload = Omit<Student, 'id' | 'admissionNo' | 'admittedOn'> & {
  admittedOn?: string
}

export const studentService = {
  list: (q?: ListQuery) =>
    request<{ data: Student[]; total: number; page?: number; limit?: number; totalPages?: number }>(
      `/students${qs(q)}`,
    ),
  get: (id: number) => request<Student>(`/students/${id}`),
  create: (body: StudentPayload) => request<Student>('/students', { method: 'POST', json: body }),
  update: (id: number, body: StudentPayload) =>
    request<Student>(`/students/${id}`, { method: 'PUT', json: body }),
  remove: (id: number) => request<void>(`/students/${id}`, { method: 'DELETE' }),
}

export type TeacherPayload = Omit<Teacher, 'id' | 'employeeId' | 'joinedOn'> & {
  joinedOn?: string
}

export const teacherService = {
  list: (q?: ListQuery) =>
    request<{ data: Teacher[]; total: number; page?: number; limit?: number; totalPages?: number }>(
      `/teachers${qs(q)}`,
    ),
  get: (id: number) => request<Teacher>(`/teachers/${id}`),
  create: (body: TeacherPayload) => request<Teacher>('/teachers', { method: 'POST', json: body }),
  update: (id: number, body: TeacherPayload) =>
    request<Teacher>(`/teachers/${id}`, { method: 'PUT', json: body }),
  remove: (id: number) => request<void>(`/teachers/${id}`, { method: 'DELETE' }),
}

export type AssignableTeacher = {
  id: number
  employeeId: string
  name: string
  subject: string
}

export const homeworkService = {
  list: (q?: ListQuery) =>
    request<{ data: ApiHomework[]; total: number; page?: number; limit?: number; totalPages?: number }>(
      `/homework${qs(q)}`,
    ),
  teachers: () =>
    request<{ data: AssignableTeacher[]; selfTeacherId: number | null }>('/homework/teachers'),
  get: (id: number) => request<ApiHomework>(`/homework/${id}`),
  create: (body: HomeworkPayload) => request<ApiHomework>('/homework', { method: 'POST', json: body }),
  update: (id: number, body: HomeworkPayload) =>
    request<ApiHomework>(`/homework/${id}`, { method: 'PUT', json: body }),
  remove: (id: number) => request<void>(`/homework/${id}`, { method: 'DELETE' }),
  publish: (id: number) => request<ApiHomework>(`/homework/${id}/publish`, { method: 'PATCH' }),
  uploadAttachment: (id: number, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return request<ApiHomework>(`/homework/${id}/attachments`, { method: 'POST', body: form })
  },
  removeAttachment: (homeworkId: number, attachmentId: number) =>
    request<ApiHomework>(`/homework/${homeworkId}/attachments/${attachmentId}`, { method: 'DELETE' }),
}

export const dashboardService = {
  summary: () => request<DashboardSummary>('/dashboard/summary'),
}

export type ParentHomeworkAttachment = ApiHomeworkAttachment
export type ParentHomework = ApiHomework
export type ParentHomeworkListResponse = {
  data: ParentHomework[]
  total: number
  page: number
  limit: number
  totalPages: number
}

/** Parent portal — public, read-only, published homework only. */
export const parentHomeworkService = {
  list: (q?: ListQuery) => request<ParentHomeworkListResponse>(`/parent/homework${qs(q)}`),
  get: (id: number) => request<ParentHomework>(`/parent/homework/${id}`),
  attachmentStreamUrl: (attachmentId: number) => `/api/parent/attachments/${attachmentId}`,
}

export const parentService = parentHomeworkService
