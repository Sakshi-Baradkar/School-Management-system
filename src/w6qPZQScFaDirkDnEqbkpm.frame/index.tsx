import React, { useMemo, useState } from 'react'
import { AlertCircle, Download, Eye, MapPin, Pencil, Phone, Plus, RotateCw, Trash2, Users } from 'lucide-react'

import { AppShell, type AppShellUser } from '../shared/edumanage/AppShell'
import { Avatar, Badge, Button, DetailList, EmptyState, IconButton, PageHeader, SearchInput, Select } from '../shared/edumanage/ui'
import { ConfirmDialog, Modal } from '../shared/edumanage/Modal'
import { ToastStack, useToasts } from '../shared/edumanage/Toast'
import { ApiError } from '../shared/edumanage/api/client'
import type { StudentPayload } from '../shared/edumanage/api/services'
import { CLASSES, SECTIONS, STUDENTS } from '../shared/edumanage/data'
import type { AdminPage, Student } from '../shared/edumanage/types'
import { StudentForm } from './components/StudentForm'

type Props = Partial<typeof args> & {
  liveMode?: boolean
  user?: AppShellUser | null
  students?: Student[]
  total?: number
  page?: number
  totalPages?: number
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  query?: string
  onQueryChange?: (q: string) => void
  cls?: string
  onClsChange?: (cls: string) => void
  section?: string
  onSectionChange?: (section: string) => void
  onPageChange?: (page: number) => void
  onViewStudent?: (student: Student) => Promise<Student>
  onSaveStudent?: (payload: StudentPayload, existing?: Student) => Promise<Student | void>
  onDeleteStudent?: (student: Student) => Promise<void>
  onNavigate?: (page: AdminPage) => void
  onLogout?: () => void
  onParentPortal?: () => void
}

export default function Students(props: Props) {
  const {
    state,
    openModal,
    liveMode = false,
    user,
    students: liveStudents,
    total: liveTotal,
    page = 1,
    totalPages = 1,
    loading = false,
    error,
    onRetry,
    query: controlledQuery,
    onQueryChange,
    cls: controlledCls,
    onClsChange,
    section: controlledSection,
    onSectionChange,
    onPageChange,
    onViewStudent,
    onSaveStudent,
    onDeleteStudent,
    onNavigate,
    onLogout,
    onParentPortal,
  } = { ...args, ...props }

  const [mockStudents, setMockStudents] = useState<Student[]>(state === 'empty' ? [] : STUDENTS)
  const [localQuery, setLocalQuery] = useState('')
  const [localCls, setLocalCls] = useState('')
  const [localSection, setLocalSection] = useState('')
  const [editing, setEditing] = useState<Student | 'new' | null>(openModal === 'add' ? 'new' : null)
  const [viewing, setViewing] = useState<Student | null>(openModal === 'view' ? STUDENTS[0] : null)
  const [viewLoading, setViewLoading] = useState(false)
  const [deleting, setDeleting] = useState<Student | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [deletingBusy, setDeletingBusy] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [formFieldErrors, setFormFieldErrors] = useState<Record<string, string> | null>(null)
  const { toasts, push, dismiss } = useToasts()

  const query = liveMode ? (controlledQuery ?? '') : localQuery
  const cls = liveMode ? (controlledCls ?? '') : localCls
  const section = liveMode ? (controlledSection ?? '') : localSection

  const setQuery = (v: string) => (liveMode ? onQueryChange?.(v) : setLocalQuery(v))
  const setCls = (v: string) => (liveMode ? onClsChange?.(v) : setLocalCls(v))
  const setSection = (v: string) => (liveMode ? onSectionChange?.(v) : setLocalSection(v))

  const mockFiltered = useMemo(() => {
    const q = localQuery.trim().toLowerCase()
    return mockStudents.filter((s) => {
      if (localCls && s.className !== localCls) return false
      if (localSection && s.section !== localSection) return false
      if (!q) return true
      return [s.firstName, s.lastName, s.admissionNo, s.parentName, s.parentMobile]
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
  }, [mockStudents, localQuery, localCls, localSection])

  const displayed = liveMode ? (liveStudents ?? []) : mockFiltered
  const totalCount = liveMode ? (liveTotal ?? displayed.length) : mockStudents.length
  const hasFilters = Boolean(query.trim() || cls || section)

  function openEditModal(target: Student | 'new') {
    setFormError(null)
    setFormFieldErrors(null)
    setEditing(target)
  }

  async function openViewModal(s: Student) {
    setViewing(s)
    if (!liveMode || !onViewStudent) return
    setViewLoading(true)
    try {
      const fresh = await onViewStudent(s)
      setViewing(fresh)
    } catch (err) {
      push('error', 'Failed to load details', err instanceof ApiError ? err.message : 'Unable to fetch student record.')
    } finally {
      setViewLoading(false)
    }
  }

  async function save(values: Omit<Student, 'id'>) {
    if (liveMode && onSaveStudent) {
      setSubmitting(true)
      setFormError(null)
      setFormFieldErrors(null)
      const payload: StudentPayload = {
        firstName: values.firstName,
        lastName: values.lastName,
        className: values.className,
        section: values.section,
        parentName: values.parentName,
        parentMobile: values.parentMobile,
        address: values.address,
      }
      try {
        const saved = await onSaveStudent(payload, editing === 'new' ? undefined : (editing ?? undefined))
        const admNo = saved && 'admissionNo' in saved ? saved.admissionNo : editing !== 'new' ? editing?.admissionNo : ''
        if (editing === 'new') {
          push('success', 'Student added', `${values.firstName} ${values.lastName}${admNo ? ` · ${admNo}` : ''}`)
        } else {
          push('success', 'Changes saved', `${values.firstName} ${values.lastName}’s record was updated.`)
        }
        setEditing(null)
      } catch (err) {
        if (err instanceof ApiError) {
          setFormError(err.message)
          setFormFieldErrors(err.errors ?? null)
        } else {
          setFormError('Unable to save student. Please try again.')
        }
      } finally {
        setSubmitting(false)
      }
      return
    }

    if (editing === 'new') {
      setMockStudents((list) => [{ ...values, id: Date.now() }, ...list])
      push('success', 'Student added', `${values.firstName} ${values.lastName} · ${values.className}-${values.section}`)
    } else if (editing) {
      setMockStudents((list) => list.map((s) => (s.id === editing.id ? { ...editing, ...values } : s)))
      push('success', 'Changes saved', `${values.firstName} ${values.lastName}’s record was updated.`)
    }
    setEditing(null)
  }

  async function confirmDelete() {
    if (!deleting || deletingBusy) return
    if (liveMode && onDeleteStudent) {
      setDeletingBusy(true)
      try {
        await onDeleteStudent(deleting)
        push('info', 'Student removed', `${deleting.firstName} ${deleting.lastName} was deleted.`)
        setDeleting(null)
      } catch (err) {
        push('error', 'Delete failed', err instanceof ApiError ? err.message : 'Unable to delete student.')
        setDeleting(null)
      } finally {
        setDeletingBusy(false)
      }
      return
    }

    setMockStudents((list) => list.filter((s) => s.id !== deleting.id))
    push('info', 'Student removed', `${deleting.firstName} ${deleting.lastName} was deleted.`)
    setDeleting(null)
  }

  function handleExport() {
    if (displayed.length === 0) {
      push('info', 'Nothing to export', 'There are no student records in the current view.')
      return
    }
    const headers = ['Admission No', 'First Name', 'Last Name', 'Class', 'Section', 'Parent Name', 'Parent Mobile', 'Address', 'Admitted On']
    const escapeCsv = (val: string) => `"${String(val ?? '').replace(/"/g, '""')}"`
    const rows = displayed.map((s) =>
      [s.admissionNo, s.firstName, s.lastName, s.className, s.section, s.parentName, s.parentMobile, s.address, s.admittedOn]
        .map(escapeCsv)
        .join(','),
    )
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'students.csv'
    link.click()
    URL.revokeObjectURL(url)
    push('info', 'Export downloaded', `${displayed.length} student record${displayed.length === 1 ? '' : 's'} exported.`)
  }

  return (
    <AppShell active="students" user={user} onNavigate={onNavigate} onLogout={onLogout} onParentPortal={onParentPortal}>
      <PageHeader
        title="Students"
        description={
          liveMode
            ? `${totalCount} student${totalCount === 1 ? '' : 's'} enrolled`
            : `${totalCount} students enrolled across ${CLASSES.length} classes`
        }
        actions={
          <>
            <Button variant="secondary" onClick={handleExport}>
              <Download className="size-4" /> Export
            </Button>
            <Button onClick={() => openEditModal('new')}>
              <Plus className="size-4" /> Add student
            </Button>
          </>
        }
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
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-line p-4 md:flex-row md:items-center">
          <SearchInput value={query} onChange={setQuery} placeholder="Search by name or admission no." className="md:max-w-sm md:flex-1" />
          <div className="grid grid-cols-2 gap-3 md:ml-auto md:flex">
            <Select value={cls} onChange={(e) => setCls(e.target.value)} className="md:w-36" aria-label="Filter by class">
              <option value="">All classes</option>
              {CLASSES.map((c) => <option key={c}>{c}</option>)}
            </Select>
            <Select value={section} onChange={(e) => setSection(e.target.value)} className="md:w-36" aria-label="Filter by section">
              <option value="">All sections</option>
              {SECTIONS.map((s) => <option key={s} value={s}>Section {s}</option>)}
            </Select>
          </div>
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
              icon={<Users className="size-5" />}
              title={error ? 'Unable to load students' : 'No students yet'}
              body={error ? 'Check your connection or retry fetching student records.' : 'Add your first student to start building class lists and sharing homework with parents.'}
              action={
                error && onRetry ? (
                  <Button variant="secondary" onClick={onRetry}><RotateCw className="size-4" /> Retry</Button>
                ) : (
                  <Button onClick={() => openEditModal('new')}><Plus className="size-4" /> Add student</Button>
                )
              }
            />
          ) : (
            <EmptyState
              icon={<Users className="size-5" />}
              title="No students match"
              body="Try a different name or admission number, or clear the filters."
              action={<Button variant="secondary" onClick={() => { setQuery(''); setCls(''); setSection('') }}>Clear filters</Button>}
            />
          )
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-canvas text-left text-xs text-muted">
                    <th className="px-4 py-2.5 font-medium">Admission no.</th>
                    <th className="px-3 py-2.5 font-medium">Student</th>
                    <th className="px-3 py-2.5 font-medium">Class</th>
                    <th className="px-3 py-2.5 font-medium">Parent</th>
                    <th className="px-3 py-2.5 font-medium">Parent mobile</th>
                    <th className="px-3 py-2.5 font-medium">Address</th>
                    <th className="px-4 py-2.5 text-right font-medium"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-2">
                  {displayed.map((s) => (
                    <tr key={s.id} className="transition-colors duration-150 hover:bg-canvas/60">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[12.5px] text-ink-2">{s.admissionNo}</td>
                      <td className="px-3 py-3">
                        <button type="button" onClick={() => void openViewModal(s)} className="flex items-center gap-2.5 text-left">
                          <Avatar name={`${s.firstName} ${s.lastName}`} size="sm" />
                          <span className="whitespace-nowrap font-medium text-ink hover:text-brand-700">{s.firstName} {s.lastName}</span>
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3"><Badge tone="brand">{s.className.replace('Class ', '')}-{s.section}</Badge></td>
                      <td className="whitespace-nowrap px-3 py-3 text-ink-2">{s.parentName}</td>
                      <td className="whitespace-nowrap px-3 py-3 tabular-nums text-ink-2">{s.parentMobile}</td>
                      <td className="max-w-[220px] truncate px-3 py-3 text-muted" title={s.address}>{s.address}</td>
                      <td className="px-4 py-3">
                        <RowActions onView={() => void openViewModal(s)} onEdit={() => openEditModal(s)} onDelete={() => setDeleting(s)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile / tablet list */}
            <ul className="divide-y divide-line-2 lg:hidden">
              {displayed.map((s) => (
                <li key={s.id} className="flex items-start gap-3 px-4 py-4">
                  <Avatar name={`${s.firstName} ${s.lastName}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <button type="button" onClick={() => void openViewModal(s)} className="font-medium text-ink">{s.firstName} {s.lastName}</button>
                      <Badge tone="brand">{s.className.replace('Class ', '')}-{s.section}</Badge>
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-muted">{s.admissionNo}</p>
                    <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-2"><Phone className="size-3.5 text-subtle" />{s.parentName} · {s.parentMobile}</p>
                    <p className="mt-1 flex items-start gap-1.5 text-[13px] text-muted"><MapPin className="mt-0.5 size-3.5 shrink-0 text-subtle" /><span className="line-clamp-1">{s.address}</span></p>
                  </div>
                  <RowActions onView={() => void openViewModal(s)} onEdit={() => openEditModal(s)} onDelete={() => setDeleting(s)} />
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-[13px] text-muted">
              <span>
                Showing {displayed.length} of {totalCount}
                {hasFilters ? ' (filtered)' : ''}
                {liveMode && totalPages > 1 ? ` · Page ${page} of ${totalPages}` : ''}
              </span>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!liveMode || page <= 1 || loading}
                  onClick={() => onPageChange?.(page - 1)}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!liveMode || page >= totalPages || loading}
                  onClick={() => onPageChange?.(page + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Add / edit */}
      <Modal
        open={editing !== null}
        onClose={() => { if (!submitting) setEditing(null) }}
        title={editing === 'new' ? 'Add student' : 'Edit student'}
        description={editing === 'new' ? 'Admission number is generated automatically on save.' : undefined}
        size="lg"
      >
        {editing !== null && (
          <StudentForm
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

      {/* View */}
      <Modal
        open={viewing !== null}
        onClose={() => setViewing(null)}
        title="Student details"
        size="md"
        footer={
          viewing && (
            <>
              <Button variant="secondary" onClick={() => setViewing(null)}>Close</Button>
              <Button onClick={() => { openEditModal(viewing); setViewing(null) }}><Pencil className="size-4" /> Edit</Button>
            </>
          )
        }
      >
        {viewing && (
          <>
            <div className="mb-6 flex items-center gap-4">
              <Avatar name={`${viewing.firstName} ${viewing.lastName}`} size="lg" />
              <div>
                <p className="text-lg font-semibold text-ink">{viewing.firstName} {viewing.lastName}</p>
                <p className="text-sm text-muted">
                  {viewing.className} · Section {viewing.section}
                  {viewLoading ? ' · Refreshing…' : ''}
                </p>
              </div>
            </div>
            <DetailList
              items={[
                { label: 'Admission number', value: <span className="font-mono">{viewing.admissionNo}</span> },
                { label: 'Admitted on', value: viewing.admittedOn },
                { label: 'Parent name', value: viewing.parentName },
                { label: 'Parent mobile', value: viewing.parentMobile },
                { label: 'Address', value: viewing.address },
              ]}
            />
          </>
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => { if (!deletingBusy) setDeleting(null) }}
        onConfirm={() => void confirmDelete()}
        title="Delete student?"
        confirmLabel={deletingBusy ? 'Deleting…' : 'Delete student'}
        body={deleting && <>This removes <strong className="font-semibold text-ink">{deleting.firstName} {deleting.lastName}</strong> ({deleting.admissionNo}). This can’t be undone.</>}
      />

      <ToastStack toasts={toasts} dismiss={dismiss} />
    </AppShell>
  )
}

export const args = {
  state: 'default',
  openModal: 'none',
}

export const argTypes = {
  state: { control: 'radio', options: ['default', 'empty'] },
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
