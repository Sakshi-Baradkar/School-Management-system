import React, { useMemo, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { AlertCircle, BookOpenCheck, CalendarClock, Eye, Loader2, Paperclip, Pencil, Plus, RotateCw, Send, Trash2 } from 'lucide-react'

import { AppShell, type AppShellUser } from '../shared/edumanage/AppShell'
import { Button, EmptyState, IconButton, PageHeader, SearchInput, Select } from '../shared/edumanage/ui'
import { ConfirmDialog, Modal } from '../shared/edumanage/Modal'
import { ToastStack, useToasts } from '../shared/edumanage/Toast'
import { StatusBadge } from '../shared/edumanage/StatusBadge'
import { AttachmentIcon, AttachmentViewer } from '../shared/edumanage/AttachmentViewer'
import { ApiError } from '../shared/edumanage/api/client'
import type { ApiHomework } from '../shared/edumanage/api/services'
import { CLASSES, HOMEWORK, SUBJECTS } from '../shared/edumanage/data'
import type { AdminPage, Attachment, Homework, HomeworkStatus, Teacher } from '../shared/edumanage/types'
import { HomeworkForm, type HomeworkValues } from './components/HomeworkForm'

type Props = Partial<typeof args> & {
  liveMode?: boolean
  user?: AppShellUser | null
  homework?: ApiHomework[]
  teachers?: Pick<Teacher, 'id' | 'employeeId' | 'name' | 'subject'>[]
  defaultTeacherId?: number | null
  teachersLoading?: boolean
  teachersNotice?: string | null
  total?: number
  page?: number
  totalPages?: number
  loading?: boolean
  error?: string | null
  onRetry?: () => void
  tab?: Tab
  onTabChange?: (tab: Tab) => void
  query?: string
  onQueryChange?: (q: string) => void
  subject?: string
  onSubjectChange?: (subject: string) => void
  cls?: string
  onClsChange?: (cls: string) => void
  onPageChange?: (page: number) => void
  onViewHomework?: (id: number) => Promise<ApiHomework>
  onSaveHomework?: (
    values: HomeworkValues,
    publish: boolean,
    existing?: ApiHomework,
  ) => Promise<{ saved: ApiHomework; uploadError?: string }>
  onPublishHomework?: (id: number) => Promise<ApiHomework>
  onDeleteHomework?: (id: number) => Promise<void>
  onNavigate?: (page: AdminPage) => void
  onLogout?: () => void
  onParentPortal?: () => void
}

export type Tab = 'all' | HomeworkStatus

type DisplayHomework = {
  id: number
  title: string
  description: string
  subject: string
  className: string
  dueDate: string
  status: HomeworkStatus
  rawStatus: 'draft' | 'published' | 'overdue'
  teacherName: string
  attachments: Attachment[]
  mockRaw?: Homework
  apiRaw?: ApiHomework
}

function formatBytes(bytes: number) {
  return bytes > 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function fromApiHomework(h: ApiHomework): DisplayHomework {
  return {
    id: h.id,
    title: h.title,
    description: h.description,
    subject: h.subject,
    className: h.className,
    dueDate: h.dueDate,
    status: h.isOverdue ? 'overdue' : h.status,
    rawStatus: h.status,
    teacherName: h.teacher?.name ?? 'Assigned teacher',
    attachments: h.attachments.map((a) => ({
      name: a.originalName,
      kind: a.kind,
      size: formatBytes(a.sizeBytes),
      url: a.streamUrl,
    })),
    apiRaw: h,
  }
}

function fromMockHomework(h: Homework): DisplayHomework {
  return {
    id: h.id,
    title: h.title,
    description: h.description,
    subject: h.subject,
    className: h.className,
    dueDate: h.dueDate,
    status: h.status,
    rawStatus: h.status,
    teacherName: h.teacher,
    attachments: h.attachments,
    mockRaw: h,
  }
}

export default function HomeworkPage(props: Props) {
  const {
    openModal,
    liveMode = false,
    user,
    homework: liveItems,
    teachers = [],
    defaultTeacherId = null,
    teachersLoading = false,
    teachersNotice,
    total: liveTotal,
    page = 1,
    totalPages = 1,
    loading = false,
    error,
    onRetry,
    tab: controlledTab,
    onTabChange,
    query: controlledQuery,
    onQueryChange,
    subject: controlledSubject,
    onSubjectChange,
    cls: controlledCls,
    onClsChange,
    onPageChange,
    onViewHomework,
    onSaveHomework,
    onPublishHomework,
    onDeleteHomework,
    onNavigate,
    onLogout,
    onParentPortal,
  } = { ...args, ...props }

  const [mockItems, setMockItems] = useState<Homework[]>(HOMEWORK)
  const [localTab, setLocalTab] = useState<Tab>('all')
  const [localQuery, setLocalQuery] = useState('')
  const [localSubject, setLocalSubject] = useState('')
  const [localCls, setLocalCls] = useState('')
  const [editing, setEditing] = useState<Homework | ApiHomework | 'new' | null>(openModal === 'create' ? 'new' : null)
  const [previewing, setPreviewing] = useState<DisplayHomework | null>(
    openModal === 'preview' ? fromMockHomework(HOMEWORK[2]) : null,
  )
  const [previewLoading, setPreviewLoading] = useState(false)
  const [activeAtt, setActiveAtt] = useState(0)
  const [deleting, setDeleting] = useState<DisplayHomework | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [publishingId, setPublishingId] = useState<number | null>(null)
  const [deletingBusy, setDeletingBusy] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [formFieldErrors, setFormFieldErrors] = useState<Record<string, string> | null>(null)
  const { toasts, push, dismiss } = useToasts()

  const tab = liveMode ? (controlledTab ?? 'all') : localTab
  const query = liveMode ? (controlledQuery ?? '') : localQuery
  const subject = liveMode ? (controlledSubject ?? '') : localSubject
  const cls = liveMode ? (controlledCls ?? '') : localCls

  const setTab = (t: Tab) => (liveMode ? onTabChange?.(t) : setLocalTab(t))
  const setQuery = (v: string) => (liveMode ? onQueryChange?.(v) : setLocalQuery(v))
  const setSubject = (v: string) => (liveMode ? onSubjectChange?.(v) : setLocalSubject(v))
  const setCls = (v: string) => (liveMode ? onClsChange?.(v) : setLocalCls(v))

  const mockCounts = useMemo(
    () => ({
      all: mockItems.length,
      published: mockItems.filter((h) => h.status === 'published').length,
      draft: mockItems.filter((h) => h.status === 'draft').length,
      overdue: mockItems.filter((h) => h.status === 'overdue').length,
    }),
    [mockItems],
  )

  const mockFiltered = useMemo(() => {
    const q = localQuery.trim().toLowerCase()
    return mockItems
      .filter(
        (h) =>
          (localTab === 'all' || h.status === localTab) &&
          (!localSubject || h.subject === localSubject) &&
          (!localCls || h.className === localCls) &&
          (!q || `${h.title} ${h.teacher}`.toLowerCase().includes(q)),
      )
      .map(fromMockHomework)
  }, [mockItems, localTab, localQuery, localSubject, localCls])

  const displayed = useMemo(
    () => (liveMode ? (liveItems ?? []).map(fromApiHomework) : mockFiltered),
    [liveMode, liveItems, mockFiltered],
  )

  const totalCount = liveMode ? (liveTotal ?? displayed.length) : mockItems.length
  const hasFilters = Boolean(query.trim() || subject || cls || tab !== 'all')

  function openEditModal(target: Homework | ApiHomework | 'new') {
    setFormError(null)
    setFormFieldErrors(null)
    setEditing(target)
  }

  async function openPreviewModal(item: DisplayHomework) {
    setPreviewing(item)
    setActiveAtt(0)
    if (!liveMode || !onViewHomework) return
    setPreviewLoading(true)
    try {
      const fresh = await onViewHomework(item.id)
      setPreviewing(fromApiHomework(fresh))
    } catch (err) {
      push('error', 'Failed to load homework', err instanceof ApiError ? err.message : 'Unable to fetch homework details.')
    } finally {
      setPreviewLoading(false)
    }
  }

  async function save(values: HomeworkValues, publishNow: boolean) {
    if (liveMode && onSaveHomework) {
      setSubmitting(true)
      setFormError(null)
      setFormFieldErrors(null)
      try {
        const existingApi = editing && editing !== 'new' && 'teacherId' in editing ? editing : undefined
        const { saved, uploadError } = await onSaveHomework(values, publishNow, existingApi)
        if (uploadError) {
          setEditing(saved)
          setFormError(`Homework saved, but attachment upload failed: ${uploadError}`)
          push('error', 'Attachment upload failed', uploadError)
          return
        }
        push(
          'success',
          saved.status === 'published' ? 'Homework published' : 'Draft saved',
          saved.status === 'published'
            ? `Parents of ${saved.className} can now see “${saved.title}”.`
            : saved.title,
        )
        setEditing(null)
      } catch (err) {
        if (err instanceof ApiError) {
          setFormError(err.message)
          setFormFieldErrors(err.errors ?? null)
        } else {
          setFormError('Unable to save homework. Please try again.')
        }
      } finally {
        setSubmitting(false)
      }
      return
    }

    const status: HomeworkStatus = publishNow ? 'published' : 'draft'
    const baseData = {
      title: values.title,
      description: values.description,
      subject: values.subject,
      className: values.className,
      dueDate: values.dueDate,
      attachments: values.attachments,
    }
    if (editing === 'new') {
      setMockItems((l) => [
        { ...baseData, id: Date.now(), status, teacher: 'Anita Raghavan', createdAt: new Date().toISOString().slice(0, 10) },
        ...l,
      ])
    } else if (editing && !('teacherId' in editing)) {
      setMockItems((l) => l.map((h) => (h.id === editing.id ? { ...h, ...baseData, status: publishNow ? 'published' : h.status } : h)))
    }
    push('success', publishNow ? 'Homework published' : 'Draft saved', publishNow ? `Parents of ${values.className} can now see “${values.title}”.` : values.title)
    setEditing(null)
  }

  async function publish(h: DisplayHomework) {
    if (liveMode && onPublishHomework) {
      if (publishingId !== null) return
      setPublishingId(h.id)
      try {
        await onPublishHomework(h.id)
        push('success', 'Homework published', `Parents of ${h.className} can now see it.`)
      } catch (err) {
        push('error', 'Publish failed', err instanceof ApiError ? err.message : 'Unable to publish homework.')
      } finally {
        setPublishingId(null)
      }
      return
    }

    setMockItems((l) => l.map((x) => (x.id === h.id ? { ...x, status: 'published' } : x)))
    push('success', 'Homework published', `Parents of ${h.className} can now see it.`)
  }

  async function confirmDelete() {
    if (!deleting || deletingBusy) return
    if (liveMode && onDeleteHomework) {
      setDeletingBusy(true)
      try {
        await onDeleteHomework(deleting.id)
        push('info', 'Homework deleted', deleting.title)
        setDeleting(null)
      } catch (err) {
        push('error', 'Delete failed', err instanceof ApiError ? err.message : 'Unable to delete homework.')
        setDeleting(null)
      } finally {
        setDeletingBusy(false)
      }
      return
    }

    setMockItems((l) => l.filter((h) => h.id !== deleting.id))
    push('info', 'Homework deleted', deleting.title)
    setDeleting(null)
  }

  const TABS: { id: Tab; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'published', label: 'Published' },
    { id: 'draft', label: 'Drafts' },
    { id: 'overdue', label: 'Overdue' },
  ]

  return (
    <AppShell active="homework" user={user} onNavigate={onNavigate} onLogout={onLogout} onParentPortal={onParentPortal}>
      <PageHeader
        title="Homework"
        description="Create assignments, attach worksheets and videos, and publish to parents."
        actions={<Button onClick={() => openEditModal('new')}><Plus className="size-4" /> New homework</Button>}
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

      {/* Status tabs */}
      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => {
          const on = tab === t.id
          const badgeCount = liveMode ? (on ? totalCount : undefined) : mockCounts[t.id]
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`-mb-px flex h-10 shrink-0 items-center gap-2 border-b-2 px-3 text-sm transition-colors duration-150 ${
                on ? 'border-brand-600 font-medium text-ink' : 'border-transparent text-muted hover:text-ink'
              }`}
            >
              {t.label}
              {badgeCount !== undefined && (
                <span className={`rounded-full px-1.5 text-[11px] tabular-nums ${on ? 'bg-brand-50 text-brand-700' : 'bg-line-2 text-muted'}`}>
                  {badgeCount}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center">
        <SearchInput value={query} onChange={setQuery} placeholder="Search by title or teacher" className="md:max-w-sm md:flex-1" />
        <div className="grid grid-cols-2 gap-3 md:ml-auto md:flex">
          <Select value={subject} onChange={(e) => setSubject(e.target.value)} className="md:w-44" aria-label="Filter by subject">
            <option value="">All subjects</option>
            {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
          </Select>
          <Select value={cls} onChange={(e) => setCls(e.target.value)} className="md:w-36" aria-label="Filter by class">
            <option value="">All classes</option>
            {CLASSES.map((c) => <option key={c}>{c}</option>)}
          </Select>
        </div>
      </div>

      <div className="mt-4 overflow-hidden rounded-xl border border-line bg-surface">
        {liveMode && loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-lg bg-line-2" />
            ))}
          </div>
        ) : displayed.length === 0 ? (
          !hasFilters && totalCount === 0 ? (
            <EmptyState
              icon={<BookOpenCheck className="size-5" />}
              title={error ? 'Unable to load homework' : 'No homework yet'}
              body={error ? 'Check your connection or retry loading assignments.' : 'Create your first assignment and attach PDFs, images or videos for parents.'}
              action={
                error && onRetry ? (
                  <Button variant="secondary" onClick={onRetry}><RotateCw className="size-4" /> Retry</Button>
                ) : (
                  <Button onClick={() => openEditModal('new')}><Plus className="size-4" /> New homework</Button>
                )
              }
            />
          ) : (
            <EmptyState
              icon={<BookOpenCheck className="size-5" />}
              title="Nothing here"
              body="No homework matches these filters."
              action={<Button variant="secondary" onClick={() => { setQuery(''); setSubject(''); setCls(''); setTab('all') }}>Reset filters</Button>}
            />
          )
        ) : (
          <>
            <ul className="divide-y divide-line-2">
              {displayed.map((h) => (
                <li key={h.id} className="flex flex-col gap-3 px-4 py-4 sm:px-5 md:flex-row md:items-center md:gap-6">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <button type="button" onClick={() => void openPreviewModal(h)} className="text-left text-[15px] font-medium text-ink hover:text-brand-700">
                        {h.title}
                      </button>
                      <StatusBadge status={h.status} />
                    </div>
                    <p className="mt-1 line-clamp-1 text-[13px] text-muted">{h.description}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-2">
                      <span className="font-medium">{h.subject}</span>
                      <span>{h.className}</span>
                      <span className="text-muted">{h.teacherName}</span>
                      {h.attachments.length > 0 && (
                        <span className="inline-flex items-center gap-1.5 text-muted">
                          <Paperclip className="size-3.5" />
                          {h.attachments.map((a, i) => <AttachmentIcon key={`${a.name}-${i}`} kind={a.kind} className="size-3.5" />)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 md:justify-end">
                    <div className={`flex items-center gap-1.5 whitespace-nowrap text-[13px] ${h.status === 'overdue' ? 'font-medium text-bad' : 'text-ink-2'}`}>
                      <CalendarClock className="size-4 opacity-70" />
                      Due {format(parseISO(h.dueDate), 'EEE, d MMM')}
                    </div>
                    <div className="flex items-center gap-0.5">
                      {h.rawStatus === 'draft' ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={publishingId === h.id}
                          onClick={() => void publish(h)}
                          className="mr-1"
                        >
                          {publishingId === h.id ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
                          {publishingId === h.id ? 'Publishing…' : 'Publish'}
                        </Button>
                      ) : (
                        <IconButton label="Preview as parent" onClick={() => void openPreviewModal(h)}><Eye className="size-4" /></IconButton>
                      )}
                      <IconButton
                        label="Edit"
                        onClick={() => openEditModal(h.apiRaw ?? h.mockRaw ?? 'new')}
                      >
                        <Pencil className="size-4" />
                      </IconButton>
                      <IconButton label="Delete" onClick={() => setDeleting(h)} className="hover:bg-danger-bg hover:text-danger"><Trash2 className="size-4" /></IconButton>
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {liveMode && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-[13px] text-muted sm:px-5">
                <span>
                  Showing {displayed.length} of {totalCount}
                  {hasFilters ? ' (filtered)' : ''}
                  {totalPages > 1 ? ` · Page ${page} of ${totalPages}` : ''}
                </span>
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
              </div>
            )}
          </>
        )}
      </div>

      {/* Create / edit */}
      <Modal
        open={editing !== null}
        onClose={() => { if (!submitting) setEditing(null) }}
        title={editing === 'new' ? 'New homework' : 'Edit homework'}
        size="lg"
      >
        {editing !== null && (
          <HomeworkForm
            key={editing === 'new' ? 'new' : editing.id}
            initial={editing === 'new' ? undefined : editing}
            liveMode={liveMode}
            teachers={teachers}
            defaultTeacherId={defaultTeacherId}
            teachersLoading={teachersLoading}
            teachersNotice={teachersNotice}
            submitting={submitting}
            serverError={formError}
            serverFieldErrors={formFieldErrors}
            onCancel={() => setEditing(null)}
            onSave={save}
          />
        )}
      </Modal>

      {/* Preview */}
      <Modal
        open={previewing !== null}
        onClose={() => setPreviewing(null)}
        title={previewing?.title ?? ''}
        description={
          previewing
            ? `${previewing.subject} · ${previewing.className} · Due ${format(parseISO(previewing.dueDate), 'd MMM yyyy')}${previewLoading ? ' · Refreshing…' : ''}`
            : undefined
        }
        size="xl"
      >
        {previewing && (
          <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
            <div className="min-w-0">
              {previewing.attachments[activeAtt] ? (
                liveMode && previewing.rawStatus === 'draft' ? (
                  <p className="rounded-lg bg-canvas px-4 py-10 text-center text-sm text-muted">
                    Draft attachments become streamable in the Parent Portal once this homework is published.
                  </p>
                ) : (
                  <AttachmentViewer
                    attachment={previewing.attachments[activeAtt]}
                    docTitle={previewing.title}
                    docBody={previewing.description}
                  />
                )
              ) : (
                <p className="rounded-lg bg-canvas px-4 py-10 text-center text-sm text-muted">No attachments on this homework.</p>
              )}
            </div>
            <aside>
              <p className="text-sm leading-relaxed text-ink-2">{previewing.description}</p>
              {previewing.attachments.length > 0 && (
                <ul className="mt-5 space-y-1.5">
                  {previewing.attachments.map((a, i) => (
                    <li key={`${a.name}-${i}`}>
                      <button
                        type="button"
                        onClick={() => setActiveAtt(i)}
                        className={`flex w-full items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-[13px] transition-colors duration-150 ${i === activeAtt ? 'border-brand-200 bg-brand-50' : 'border-line hover:bg-canvas'}`}
                      >
                        <AttachmentIcon kind={a.kind} />
                        <span className="min-w-0 flex-1 truncate text-ink">{a.name}</span>
                        <span className="text-xs text-muted">{a.size}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </aside>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={deleting !== null}
        onClose={() => { if (!deletingBusy) setDeleting(null) }}
        onConfirm={() => void confirmDelete()}
        title="Delete homework?"
        confirmLabel={deletingBusy ? 'Deleting…' : 'Delete'}
        body={deleting && <><strong className="font-semibold text-ink">{deleting.title}</strong> and its {deleting.attachments.length} attachment{deleting.attachments.length === 1 ? '' : 's'} will be removed from the Parent Portal.</>}
      />

      <ToastStack toasts={toasts} dismiss={dismiss} />
    </AppShell>
  )
}

export const args = {
  openModal: 'none',
}

export const argTypes = {
  openModal: { control: 'select', options: ['none', 'create', 'preview'] },
}
