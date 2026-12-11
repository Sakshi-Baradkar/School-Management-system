import React, { useMemo, useState } from 'react'
import { AlertCircle, Eye, Loader2, Mail, Pencil, Phone, Plus, RotateCw, Trash2, UserRound } from 'lucide-react'

import { AppShell, type AppShellUser } from '../shared/edumanage/AppShell'
import { Avatar, Badge, Button, DetailList, EmptyState, Field, IconButton, PageHeader, SearchInput, Select, TextInput } from '../shared/edumanage/ui'
import { ConfirmDialog, Modal } from '../shared/edumanage/Modal'
import { ToastStack, useToasts } from '../shared/edumanage/Toast'
import { ApiError } from '../shared/edumanage/api/client'
import type { TeacherPayload } from '../shared/edumanage/api/services'
import { SUBJECTS, TEACHERS } from '../shared/edumanage/data'
import type { AdminPage, Teacher } from '../shared/edumanage/types'

type Props = Partial<typeof args> & {
  liveMode?: boolean
  user?: AppShellUser | null
  teachers?: Teacher[]
  total?: number
  page?: number
  totalPages?: number
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  query?: string
  onQueryChange?: (q: string) => void
  subject?: string
  onSubjectChange?: (subject: string) => void
  onPageChange?: (page: number) => void
  onViewTeacher?: (teacher: Teacher) => Promise<Teacher>
  onSaveTeacher?: (payload: TeacherPayload, existing?: Teacher) => Promise<Teacher | void>
  onDeleteTeacher?: (teacher: Teacher) => Promise<void>
  onNavigate?: (page: AdminPage) => void
  onLogout?: () => void
  onParentPortal?: () => void
}

export default function Teachers(props: Props) {
  const {
    openModal,
    liveMode = false,
    user,
    teachers: liveTeachers,
    total: liveTotal,
    page = 1,
    totalPages = 1,
    loading = false,
    error,
    onRetry,
    query: controlledQuery,
    onQueryChange,
    subject: controlledSubject,
    onSubjectChange,
    onPageChange,
    onViewTeacher,
    onSaveTeacher,
    onDeleteTeacher,
    onNavigate,
    onLogout,
    onParentPortal,
  } = { ...args, ...props }

  const [mockTeachers, setMockTeachers] = useState<Teacher[]>(TEACHERS)
  const [localQuery, setLocalQuery] = useState('')
  const [localSubject, setLocalSubject] = useState('')
  const [editing, setEditing] = useState<Teacher | 'new' | null>(openModal === 'add' ? 'new' : null)
  const [viewing, setViewing] = useState<Teacher | null>(openModal === 'view' ? TEACHERS[0] : null)
  const [viewLoading, setViewLoading] = useState(false)
  const [deleting, setDeleting] = useState<Teacher | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [deletingBusy, setDeletingBusy] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [formFieldErrors, setFormFieldErrors] = useState<Record<string, string> | null>(null)
  const { toasts, push, dismiss } = useToasts()

  const query = liveMode ? (controlledQuery ?? '') : localQuery
  const subject = liveMode ? (controlledSubject ?? '') : localSubject

  const setQuery = (v: string) => (liveMode ? onQueryChange?.(v) : setLocalQuery(v))
  const setSubject = (v: string) => (liveMode ? onSubjectChange?.(v) : setLocalSubject(v))

  const mockFiltered = useMemo(() => {
    const q = localQuery.trim().toLowerCase()
    return mockTeachers.filter(
      (t) =>
        (!localSubject || t.subject === localSubject) &&
        (!q || [t.name, t.employeeId, t.email, t.mobile].join(' ').toLowerCase().includes(q)),
    )
  }, [mockTeachers, localQuery, localSubject])

  const displayed = liveMode ? (liveTeachers ?? []) : mockFiltered
  const totalCount = liveMode ? (liveTotal ?? displayed.length) : mockTeachers.length
  const hasFilters = Boolean(query.trim() || subject)

  function openEditModal(target: Teacher | 'new') {
    setFormError(null)
    setFormFieldErrors(null)
    setEditing(target)
  }

  function openDeleteModal(t: Teacher) {
    setDeleteError(null)
    setDeleting(t)
  }

  async function openViewModal(t: Teacher) {
    setViewing(t)
    if (!liveMode || !onViewTeacher) return
    setViewLoading(true)
    try {
      const fresh = await onViewTeacher(t)
      setViewing(fresh)
    } catch (err) {
      push('error', 'Failed to load profile', err instanceof ApiError ? err.message : 'Unable to fetch teacher profile.')
    } finally {
      setViewLoading(false)
    }
  }

  async function save(values: Omit<Teacher, 'id'>) {
    if (liveMode && onSaveTeacher) {
      setSubmitting(true)
      setFormError(null)
      setFormFieldErrors(null)
      const payload: TeacherPayload = {
        name: values.name,
        email: values.email,
        mobile: values.mobile,
        subject: values.subject,
      }
      try {
        const saved = await onSaveTeacher(payload, editing === 'new' ? undefined : (editing ?? undefined))
        const empId = saved && 'employeeId' in saved ? saved.employeeId : editing !== 'new' ? editing?.employeeId : ''
        if (editing === 'new') {
          push('success', 'Teacher added', `${values.name} · ${values.subject}${empId ? ` (${empId})` : ''}`)
        } else {
          push('success', 'Changes saved', `${values.name}’s profile was updated.`)
        }
        setEditing(null)
      } catch (err) {
        if (err instanceof ApiError) {
          setFormError(err.message)
          setFormFieldErrors(err.errors ?? null)
        } else {
          setFormError('Unable to save teacher. Please try again.')
        }
      } finally {
        setSubmitting(false)
      }
      return
    }

    if (editing === 'new') {
      setMockTeachers((l) => [{ ...values, id: Date.now() }, ...l])
      push('success', 'Teacher added', `${values.name} · ${values.subject}`)
    } else if (editing) {
      setMockTeachers((l) => l.map((t) => (t.id === editing.id ? { ...editing, ...values } : t)))
      push('success', 'Changes saved', `${values.name}’s profile was updated.`)
    }
    setEditing(null)
  }

  async function confirmDelete() {
    if (!deleting || deletingBusy) return
    if (liveMode && onDeleteTeacher) {
      setDeletingBusy(true)
      setDeleteError(null)
      try {
        await onDeleteTeacher(deleting)
        push('info', 'Teacher removed', `${deleting.name} was deleted.`)
        setDeleting(null)
      } catch (err) {
        const message =
          err instanceof ApiError
            ? err.message
            : 'Unable to delete teacher. Please try again.'
        setDeleteError(message)
        push('error', 'Cannot delete teacher', message)
      } finally {
        setDeletingBusy(false)
      }
      return
    }

    setMockTeachers((l) => l.filter((t) => t.id !== deleting.id))
    push('info', 'Teacher removed', `${deleting.name} was deleted.`)
    setDeleting(null)
  }

  return (
    <AppShell active="teachers" user={user} onNavigate={onNavigate} onLogout={onLogout} onParentPortal={onParentPortal}>
      <PageHeader
        title="Teachers"
        description={
          liveMode
            ? `${totalCount} teaching staff member${totalCount === 1 ? '' : 's'}`
            : `${totalCount} teaching staff across ${SUBJECTS.length} subjects`
        }
        actions={<Button onClick={() => openEditModal('new')}><Plus className="size-4" /> Add teacher</Button>}
      />

      {liveMode && error && !loading && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/25 bg-danger-bg px-4 py-3 text-sm text-danger"
        >
          <span className="flex items-center gap-2.5">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </span>
          {onRetry && (
            <Button size="sm" variant="secondary" onClick={onRetry}>
              <RotateCw className="size-3.5" /> Retry
            </Button>
          )}
        </div>
      )}

      <div className="mt-6 overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <SearchInput value={query} onChange={setQuery} placeholder="Search by name, employee ID or email" className="sm:max-w-sm sm:flex-1" />
          <Select value={subject} onChange={(e) => setSubject(e.target.value)} className="sm:ml-auto sm:w-48" aria-label="Filter by subject">
            <option value="">All subjects</option>
            {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
          </Select>
        </div>

        {liveMode && loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-11 animate-pulse rounded-lg bg-line-2" />
            ))}
          </div>
        ) : displayed.length === 0 ? (
          !hasFilters && totalCount === 0 ? (
            <EmptyState
              icon={<UserRound className="size-5" />}
              title={error ? 'Unable to load teachers' : 'No teachers yet'}
              body={error ? 'Check your connection or retry fetching teacher records.' : 'Add your first teacher to assign subjects and manage homework.'}
              action={
                error && onRetry ? (
                  <Button variant="secondary" onClick={onRetry}><RotateCw className="size-4" /> Retry</Button>
                ) : (
                  <Button onClick={() => openEditModal('new')}><Plus className="size-4" /> Add teacher</Button>
                )
              }
            />
          ) : (
            <EmptyState
              icon={<UserRound className="size-5" />}
              title="No teachers match"
              body="Check the spelling or clear the subject filter."
              action={<Button variant="secondary" onClick={() => { setQuery(''); setSubject('') }}>Clear search</Button>}
            />
          )
        ) : (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-canvas text-left text-xs text-muted">
                    <th className="px-4 py-2.5 font-medium">Employee ID</th>
                    <th className="px-3 py-2.5 font-medium">Name</th>
                    <th className="px-3 py-2.5 font-medium">Subject</th>
                    <th className="px-3 py-2.5 font-medium">Email</th>
                    <th className="px-3 py-2.5 font-medium">Mobile</th>
                    <th className="px-4 py-2.5"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-2">
                  {displayed.map((t) => (
                    <tr key={t.id} className="transition-colors duration-150 hover:bg-canvas/60">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[12.5px] text-ink-2">{t.employeeId}</td>
                      <td className="px-3 py-3">
                        <button type="button" onClick={() => void openViewModal(t)} className="flex items-center gap-2.5 text-left">
                          <Avatar name={t.name} size="sm" />
                          <span className="whitespace-nowrap font-medium text-ink hover:text-brand-700">{t.name}</span>
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3"><Badge tone="brand">{t.subject}</Badge></td>
                      <td className="max-w-[240px] truncate px-3 py-3 text-ink-2">{t.email}</td>
                      <td className="whitespace-nowrap px-3 py-3 tabular-nums text-ink-2">{t.mobile}</td>
                      <td className="px-4 py-3"><RowActions onView={() => void openViewModal(t)} onEdit={() => openEditModal(t)} onDelete={() => openDeleteModal(t)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-line-2 md:hidden">
              {displayed.map((t) => (
                <li key={t.id} className="flex items-start gap-3 px-4 py-4">
                  <Avatar name={t.name} />
                  <div className="min-w-0 flex-1">
                    <button type="button" onClick={() => void openViewModal(t)} className="font-medium text-ink">{t.name}</button>
                    <p className="mt-0.5 text-xs text-muted"><span className="font-mono">{t.employeeId}</span> · {t.subject}</p>
                    <p className="mt-2 flex items-center gap-1.5 truncate text-[13px] text-ink-2"><Mail className="size-3.5 shrink-0 text-subtle" /><span className="truncate">{t.email}</span></p>
                    <p className="mt-1 flex items-center gap-1.5 text-[13px] text-ink-2"><Phone className="size-3.5 text-subtle" />{t.mobile}</p>
                  </div>
                  <RowActions onView={() => void openViewModal(t)} onEdit={() => openEditModal(t)} onDelete={() => openDeleteModal(t)} />
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-[13px] text-muted">
              <span>
                Showing {displayed.length} of {totalCount}
                {hasFilters ? ' (filtered)' : ''}
                {liveMode && totalPages > 1 ? ` · Page ${page} of ${totalPages}` : ''}
              </span>
              {liveMode && totalPages > 1 && (
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page <= 1 || loading}
                    onClick={() => onPageChange?.(page - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={page >= totalPages || loading}
                    onClick={() => onPageChange?.(page + 1)}
                  >
                    Next
                  </Button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <Modal
        open={editing !== null}
        onClose={() => { if (!submitting) setEditing(null) }}
        title={editing === 'new' ? 'Add teacher' : 'Edit teacher'}
        description={editing === 'new' ? 'Employee ID is generated automatically on save.' : undefined}
        size="md"
      >
        {editing !== null && (
          <TeacherForm
            key={editing === 'new' ? 'new' : editing.id}
            initial={editing === 'new' ? undefined : editing}
            liveMode={liveMode}
            submitting={submitting}
            serverError={formError}
            serverFieldErrors={formFieldErrors}
            onCancel={() => setEditing(null)}
            onSave={save}
          />
        )}
      </Modal>

      <Modal
        open={viewing !== null}
        onClose={() => setViewing(null)}
        title="Teacher profile"
        footer={viewing && (
          <>
            <Button variant="secondary" onClick={() => setViewing(null)}>Close</Button>
            <Button onClick={() => { openEditModal(viewing); setViewing(null) }}><Pencil className="size-4" /> Edit</Button>
          </>
        )}
      >
        {viewing && (
          <>
            <div className="mb-6 flex items-center gap-4">
              <Avatar name={viewing.name} size="lg" />
              <div>
                <p className="text-lg font-semibold text-ink">{viewing.name}</p>
                <p className="text-sm text-muted">
                  {viewing.subject} teacher
                  {viewLoading ? ' · Refreshing…' : ''}
                </p>
              </div>
            </div>
            <DetailList
              items={[
                { label: 'Employee ID', value: <span className="font-mono">{viewing.employeeId}</span> },
                { label: 'Joined', value: viewing.joinedOn },
                { label: 'Email', value: viewing.email },
                { label: 'Mobile', value: viewing.mobile },
              ]}
            />
          </>
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => { if (!deletingBusy) { setDeleteError(null); setDeleting(null) } }}
        onConfirm={() => void confirmDelete()}
        title="Delete teacher?"
        confirmLabel={deletingBusy ? 'Deleting…' : 'Delete teacher'}
        body={
          deleting && (
            <div className="space-y-3">
              <p>
                Are you sure you want to remove <strong className="font-semibold text-ink">{deleting.name}</strong> ({deleting.employeeId})?
              </p>
              {deleteError && (
                <div role="alert" className="rounded-lg border border-danger/25 bg-danger-bg px-3 py-2 text-[13px] text-danger">
                  {deleteError}
                </div>
              )}
            </div>
          )
        }
      />

      <ToastStack toasts={toasts} dismiss={dismiss} />
    </AppShell>
  )
}

export const args = {
  openModal: 'none',
}

export const argTypes = {
  openModal: { control: 'select', options: ['none', 'add', 'view'] },
}

function RowActions({ onView, onEdit, onDelete }: { onView: () => void; onEdit: () => void; onDelete: () => void }) {
  return (
    <div className="flex shrink-0 items-center justify-end gap-0.5">
      <IconButton label="View" onClick={onView}><Eye className="size-4" /></IconButton>
      <IconButton label="Edit" onClick={onEdit}><Pencil className="size-4" /></IconButton>
      <IconButton label="Delete" onClick={onDelete} className="hover:bg-danger-bg hover:text-danger"><Trash2 className="size-4" /></IconButton>
    </div>
  )
}

type TeacherValues = Omit<Teacher, 'id'>

function TeacherForm({
  initial,
  liveMode = false,
  submitting = false,
  serverError,
  serverFieldErrors,
  onSave,
  onCancel,
}: {
  initial?: Teacher
  liveMode?: boolean
  submitting?: boolean
  serverError?: string | null
  serverFieldErrors?: Record<string, string> | null
  onSave: (v: TeacherValues) => void | Promise<void>
  onCancel: () => void
}) {
  const [v, setV] = useState<TeacherValues>(
    initial
      ? { ...initial }
      : {
          employeeId: liveMode ? '' : 'EMP-1101',
          name: '',
          email: '',
          mobile: '',
          subject: '',
          joinedOn: new Date().toISOString().slice(0, 10),
        },
  )
  const [submitted, setSubmitted] = useState(false)
  const set = (k: keyof TeacherValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setV((p) => ({ ...p, [k]: e.target.value }))
  const errors: Partial<Record<keyof TeacherValues, string>> = {}
  if (!liveMode && !v.employeeId.trim()) errors.employeeId = 'Required'
  if (!v.name.trim()) errors.name = 'Required'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) errors.email = 'Enter a valid email'
  const mobileDigits = v.mobile.replace(/\D/g, '')
  if (!/^\+?[\d\s\-()]{10,16}$/.test(v.mobile.trim()) || mobileDigits.length < 10 || mobileDigits.length > 15) {
    errors.mobile = 'Enter a valid 10-digit mobile number'
  }
  if (!v.subject) errors.subject = 'Choose a subject'
  const err = (k: keyof TeacherValues) => (submitted ? errors[k] : undefined) || serverFieldErrors?.[k]

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        setSubmitted(true)
        if (!Object.keys(errors).length) {
          void onSave(v)
        }
      }}
    >
      {serverError && (
        <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-lg border border-danger/20 bg-danger-bg px-3.5 py-2.5 text-sm text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-2" disabled={submitting}>
        {liveMode ? (
          <Field
            label="Employee ID"
            hint={initial ? 'Auto-generated ID (cannot be modified)' : 'Auto-generated on save (EMP-XXXX)'}
          >
            <TextInput
              value={initial ? initial.employeeId : 'Auto-generated on save'}
              disabled
              readOnly
              className="bg-canvas font-mono text-muted"
            />
          </Field>
        ) : (
          <Field label="Employee ID" error={err('employeeId')}>
            <TextInput value={v.employeeId} onChange={set('employeeId')} invalid={!!err('employeeId')} className="font-mono" />
          </Field>
        )}
        <Field label="Subject" error={err('subject')}>
          <Select value={v.subject} onChange={set('subject')} invalid={!!err('subject')}>
            <option value="">Select subject</option>
            {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
          </Select>
        </Field>
        <Field label="Full name" error={err('name')} className="sm:col-span-2">
          <TextInput value={v.name} onChange={set('name')} invalid={!!err('name')} placeholder="e.g. Priya Deshpande" />
        </Field>
        <Field label="Email" error={err('email')}>
          <TextInput type="email" value={v.email} onChange={set('email')} invalid={!!err('email')} placeholder="name@greenfield.edu" />
        </Field>
        <Field label="Mobile number" error={err('mobile')}>
          <TextInput value={v.mobile} onChange={set('mobile')} invalid={!!err('mobile')} inputMode="tel" placeholder="+91 98200 00000" />
        </Field>
      </fieldset>
      <div className="-mx-5 -mb-5 mt-7 flex justify-end gap-2 border-t border-line px-5 py-3.5 sm:-mx-6 sm:px-6">
        <Button variant="secondary" onClick={onCancel} disabled={submitting}>Cancel</Button>
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="size-4 animate-spin" />}
          {submitting ? 'Saving…' : initial ? 'Save changes' : 'Add teacher'}
        </Button>
      </div>
    </form>
  )
}
