// REST services for the planned Node.js + Express + MySQL backend.
// The UI preview uses sample data from ../data; swap screens over to these calls once the API exists.
import { request, setToken } from './client'
import type { Homework, Student, Teacher } from '../types'

export const authService = {
  async login(email: string, password: string, remember: boolean) {
    const res = await request<{ token: string; user: { name: string; email: string; role: string } }>('/auth/login', {
      method: 'POST',
      json: { email, password },
    })
    setToken(res.token, remember)
    return res.user
  },
  logout() {
    setToken(null)
  },
  me: () => request<{ name: string; email: string; role: string }>('/auth/me'),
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
    list: (q?: ListQuery) => request<{ data: T[]; total: number }>(`${base}${qs(q)}`),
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
  publish: (id: number) => request<Homework>(`/homework/${id}/publish`, { method: 'POST' }),
  /** Multipart upload — Express side: multer, accepting application/pdf, image/*, video/*. */
  uploadAttachment: (id: number, file: File) => {
    const form = new FormData()
    form.append('file', file)
    return request<Homework>(`/homework/${id}/attachments`, { method: 'POST', body: form })
  },
}

export const dashboardService = {
  summary: () =>
    request<{ students: number; teachers: number; homework: number }>('/dashboard/summary'),
}

/** Parent portal — read-only, scoped to the parent's children on the server. */
export const parentService = {
  homework: (q?: ListQuery) => request<{ data: Homework[] }>(`/parent/homework${qs(q)}`),
  /** Streams attachments inline (Content-Disposition: inline) so they preview without a download. */
  attachmentStreamUrl: (homeworkId: number, name: string) =>
    `/api/parent/homework/${homeworkId}/attachments/${encodeURIComponent(name)}/stream`,
}
