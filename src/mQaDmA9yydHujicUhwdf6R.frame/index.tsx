import React, { useMemo, useState } from 'react'
import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { AlertCircle, ArrowLeft, BookOpen, CalendarClock, GraduationCap, LogOut, Paperclip, RotateCw, UserRound } from 'lucide-react'

import { Avatar, Badge, Button, EmptyState, SearchInput, Select } from '../shared/edumanage/ui'
import { AttachmentIcon, AttachmentViewer, KIND_LABEL } from '../shared/edumanage/AttachmentViewer'
import type { ParentHomework } from '../shared/edumanage/api/services'
import { CLASSES, HOMEWORK, SCHOOL_NAME, SUBJECTS } from '../shared/edumanage/data'
import type { Attachment, Homework } from '../shared/edumanage/types'

type Props = Partial<typeof args> & {
  liveMode?: boolean
  homework?: ParentHomework[]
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
  cls?: string
  onClsChange?: (cls: string) => void
  onPageChange?: (page: number) => void
  selectedId?: number | null
  selectedDetail?: ParentHomework | null
  detailLoading?: boolean
  detailError?: string | null
  onRetryDetail?: () => void
  onSelectHomework?: (id: number) => void
  onClearSelection?: () => void
  onExit?: () => void
}

type DisplayParentHomework = {
  id: number
  title: string
  description: string
  subject: string
  className: string
  dueDate: string
  teacherName: string
  attachments: Attachment[]
}

const PREVIEW_TODAY = parseISO('2025-03-11')
const CHILDREN = [
  { name: 'Aarav Sharma', className: 'Class 8', section: 'A' },
  { name: 'Meera Sharma', className: 'Class 6', section: 'B' },
]

function formatBytes(bytes: number) {
  return bytes > 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`
}

function fromApiParentHomework(h: ParentHomework): DisplayParentHomework {
  return {
    id: h.id,
    title: h.title,
    description: h.description,
    subject: h.subject,
    className: h.className,
    dueDate: h.dueDate,
    teacherName: h.teacher?.name ?? 'Class Teacher',
    attachments: h.attachments.map((a) => ({
      name: a.originalName,
      kind: a.kind,
      size: formatBytes(a.sizeBytes),
      url: a.streamUrl,
    })),
  }
}

function fromMockParentHomework(h: Homework): DisplayParentHomework {
  return {
    id: h.id,
    title: h.title,
    description: h.description,
    subject: h.subject,
    className: h.className,
    dueDate: h.dueDate,
    teacherName: h.teacher,
    attachments: h.attachments,
  }
}

export default function ParentPortal(props: Props) {
  const {
    parentName,
    openDetail,
    liveMode = false,
    homework: liveHomework,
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
    cls: controlledCls,
    onClsChange,
    onPageChange,
    selectedId: controlledSelectedId,
    selectedDetail,
    detailLoading = false,
    detailError,
    onRetryDetail,
    onSelectHomework,
    onClearSelection,
    onExit,
  } = { ...args, ...props }

  const mockVisible = useMemo(() => HOMEWORK.filter((h) => h.status !== 'draft'), [])
  const [localQuery, setLocalQuery] = useState('')
  const [localSubject, setLocalSubject] = useState('')
  const [localCls, setLocalCls] = useState('')
  const [localSelectedId, setLocalSelectedId] = useState<number | null>(openDetail ? 3 : null)
  const [attIdx, setAttIdx] = useState(0)

  const query = liveMode ? (controlledQuery ?? '') : localQuery
  const subject = liveMode ? (controlledSubject ?? '') : localSubject
  const cls = liveMode ? (controlledCls ?? '') : localCls

  const setQuery = (v: string) => (liveMode ? onQueryChange?.(v) : setLocalQuery(v))
  const setSubject = (v: string) => (liveMode ? onSubjectChange?.(v) : setLocalSubject(v))
  const setCls = (v: string) => (liveMode ? onClsChange?.(v) : setLocalCls(v))

  const mockList = useMemo(() => {
    const q = localQuery.trim().toLowerCase()
    return mockVisible
      .filter(
        (h) =>
          (!localSubject || h.subject === localSubject) &&
          (!localCls || h.className === localCls) &&
          (!q || `${h.title} ${h.description}`.toLowerCase().includes(q)),
      )
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .map(fromMockParentHomework)
  }, [mockVisible, localQuery, localSubject, localCls])

  const list = useMemo(
    () => (liveMode ? (liveHomework ?? []).map(fromApiParentHomework) : mockList),
    [liveMode, liveHomework, mockList],
  )

  const totalCount = liveMode ? (liveTotal ?? list.length) : mockList.length
  const hasFilters = Boolean(query.trim() || subject || cls)
  const effectiveSelectedId = liveMode ? (controlledSelectedId ?? null) : localSelectedId

  const selected = liveMode
    ? selectedDetail
      ? fromApiParentHomework(selectedDetail)
      : list.find((h) => h.id === effectiveSelectedId) ?? null
    : list.find((h) => h.id === effectiveSelectedId) ?? null

  const desktopSelected = liveMode
    ? selectedDetail
      ? fromApiParentHomework(selectedDetail)
      : selected ?? list[0] ?? null
    : selected ?? list[0] ?? null

  const classOptions = liveMode
    ? CLASSES
    : Array.from(new Set(mockVisible.map((h) => h.className))).sort()

  const referenceToday = liveMode ? new Date() : PREVIEW_TODAY

  function open(h: DisplayParentHomework) {
    setAttIdx(0)
    if (liveMode) {
      onSelectHomework?.(h.id)
    } else {
      setLocalSelectedId(h.id)
    }
  }

  function backToList() {
    setAttIdx(0)
    if (liveMode) {
      onClearSelection?.()
    } else {
      setLocalSelectedId(null)
    }
  }

  const showMobileDetail = liveMode ? Boolean(effectiveSelectedId || detailError) : Boolean(selected)

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-canvas font-sans text-ink">
      {/* Top bar */}
      <header className="shrink-0 border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-3 px-4 sm:px-6">
          <span className="grid size-8 place-items-center rounded-lg bg-brand-600 text-white"><GraduationCap className="size-4.5" /></span>
          <div className="min-w-0 leading-tight">
            <p className="text-[15px] font-semibold tracking-tight">Parent Portal</p>
            <p className="truncate text-[11px] text-muted">{SCHOOL_NAME}</p>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {!liveMode ? (
              <span className="hidden items-center gap-2 sm:flex">
                <Avatar name={parentName} size="sm" />
                <span className="text-[13px] font-medium">{parentName}</span>
              </span>
            ) : (
              <span className="hidden text-xs text-muted sm:inline">View-only assignments</span>
            )}
            <button
              type="button"
              onClick={onExit}
              aria-label={liveMode ? 'Admin login' : 'Sign out'}
              title={liveMode ? 'Admin login' : 'Sign out'}
              className="grid size-9 place-items-center rounded-lg text-muted transition-colors duration-150 hover:bg-canvas hover:text-ink"
            >
              <LogOut className="size-4.5" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex min-h-0 w-full max-w-[1240px] flex-1 flex-col lg:flex-row lg:gap-6 lg:px-6 lg:py-6">
        {/* List column */}
        <section className={`min-h-0 flex-col lg:flex lg:w-[400px] lg:shrink-0 ${showMobileDetail ? 'hidden' : 'flex'} flex-1 lg:flex-none`}>
          <div className="px-4 pt-5 sm:px-6 lg:px-0 lg:pt-0">
            <h1 className="text-xl font-semibold tracking-tight">Homework</h1>
            <p className="mt-0.5 text-sm text-muted">
              {liveMode
                ? 'Published assignments from teachers'
                : `For ${CHILDREN.map((c) => c.name.split(' ')[0]).join(' and ')}`}
            </p>

            <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
              <Chip on={!cls} onClick={() => setCls('')}>All</Chip>
              {liveMode
                ? CLASSES.map((c) => (
                    <Chip key={c} on={cls === c} onClick={() => setCls(c)}>
                      {c}
                    </Chip>
                  ))
                : CHILDREN.map((c) => (
                    <Chip key={c.name} on={cls === c.className} onClick={() => setCls(c.className)}>
                      {c.name.split(' ')[0]} · {c.className.replace('Class ', '')}-{c.section}
                    </Chip>
                  ))}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-[1fr_170px] lg:grid-cols-1">
              <SearchInput value={query} onChange={setQuery} placeholder="Search homework" />
              <div className="grid grid-cols-2 gap-2 sm:contents lg:grid lg:grid-cols-2">
                <Select value={subject} onChange={(e) => setSubject(e.target.value)} aria-label="Filter by subject">
                  <option value="">All subjects</option>
                  {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
                </Select>
                <Select value={cls} onChange={(e) => setCls(e.target.value)} aria-label="Filter by class" className="sm:hidden lg:block">
                  <option value="">All classes</option>
                  {classOptions.map((c) => <option key={c}>{c}</option>)}
                </Select>
              </div>
            </div>
          </div>

          <div className="mt-4 flex min-h-0 flex-1 flex-col overflow-hidden border-t border-line bg-surface lg:rounded-xl lg:border">
            <div className="min-h-0 flex-1 overflow-y-auto">
              {liveMode && loading ? (
                <div className="space-y-3 p-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-20 animate-pulse rounded-lg bg-line-2" />
                  ))}
                </div>
              ) : liveMode && error ? (
                <div className="p-5">
                  <div role="alert" className="rounded-xl border border-danger/25 bg-danger-bg p-4 text-sm text-danger">
                    <div className="flex items-start gap-2.5">
                      <AlertCircle className="mt-0.5 size-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                    {onRetry && (
                      <Button size="sm" variant="secondary" onClick={onRetry} className="mt-3">
                        <RotateCw className="size-3.5" /> Retry
                      </Button>
                    )}
                  </div>
                </div>
              ) : list.length === 0 ? (
                <EmptyState
                  icon={<BookOpen className="size-5" />}
                  title={hasFilters ? 'No homework found' : 'No published homework yet'}
                  body={
                    hasFilters
                      ? 'Try another subject, class, or clear your search.'
                      : 'Assignments published by teachers will appear here.'
                  }
                  action={
                    hasFilters ? (
                      <Button variant="secondary" onClick={() => { setQuery(''); setSubject(''); setCls('') }}>
                        Reset filters
                      </Button>
                    ) : undefined
                  }
                />
              ) : (
                <ul className="divide-y divide-line-2">
                  {list.map((h) => {
                    const active = desktopSelected?.id === h.id
                    return (
                      <li key={h.id}>
                        <button
                          type="button"
                          onClick={() => open(h)}
                          className={`relative block w-full px-4 py-3.5 text-left transition-colors duration-150 sm:px-6 lg:px-4 ${active ? 'lg:bg-brand-50' : 'hover:bg-canvas'}`}
                        >
                          {active && <span className="absolute inset-y-0 left-0 hidden w-0.5 bg-brand-600 lg:block" />}
                          <div className="flex items-center justify-between gap-3 text-xs">
                            <span className="font-medium text-brand-700">{h.subject}</span>
                            <DueLabel date={h.dueDate} today={referenceToday} />
                          </div>
                          <p className="mt-1 text-[15px] font-medium leading-snug text-ink">{h.title}</p>
                          <div className="mt-1.5 flex items-center gap-3 text-xs text-muted">
                            <span>{h.className}</span>
                            {h.attachments.length > 0 && (
                              <span className="inline-flex items-center gap-1"><Paperclip className="size-3" />{h.attachments.length}</span>
                            )}
                          </div>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>

            {liveMode && !loading && !error && totalCount > 0 && (
              <div className="flex items-center justify-between gap-2 border-t border-line px-4 py-2.5 text-xs text-muted">
                <span>
                  {list.length} of {totalCount}
                  {totalPages > 1 ? ` · Page ${page}/${totalPages}` : ''}
                </span>
                {totalPages > 1 && (
                  <div className="flex gap-1.5">
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => onPageChange?.(page - 1)}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={page >= totalPages}
                      onClick={() => onPageChange?.(page + 1)}
                    >
                      Next
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Detail column */}
        <section className={`min-h-0 flex-1 overflow-y-auto bg-surface lg:block lg:rounded-xl lg:border lg:border-line ${showMobileDetail ? 'block' : 'hidden'}`}>
          {liveMode && detailLoading ? (
            <div className="space-y-4 p-6 lg:p-7">
              <div className="h-5 w-32 animate-pulse rounded bg-line-2" />
              <div className="h-8 w-2/3 animate-pulse rounded bg-line-2" />
              <div className="h-16 animate-pulse rounded bg-line-2" />
              <div className="h-64 animate-pulse rounded-lg bg-line-2" />
            </div>
          ) : liveMode && detailError ? (
            <div className="p-6 lg:p-7">
              <button type="button" onClick={backToList} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 lg:hidden">
                <ArrowLeft className="size-4" /> All homework
              </button>
              <EmptyState
                icon={<AlertCircle className="size-5 text-danger" />}
                title="Homework unavailable"
                body={detailError}
                action={
                  <div className="flex flex-wrap justify-center gap-2">
                    {onRetryDetail && (
                      <Button variant="secondary" onClick={onRetryDetail}>
                        <RotateCw className="size-4" /> Retry
                      </Button>
                    )}
                    <Button onClick={backToList}>All homework</Button>
                  </div>
                }
              />
            </div>
          ) : desktopSelected ? (
            <Detail
              h={desktopSelected}
              today={referenceToday}
              attIdx={attIdx}
              setAttIdx={setAttIdx}
              onBack={backToList}
            />
          ) : (
            liveMode &&
            !loading && (
              <div className="grid h-full place-items-center p-6 text-center text-sm text-muted">
                Select a published homework assignment to view details and attachments.
              </div>
            )
          )}
        </section>
      </div>
    </div>
  )
}

export const args = {
  parentName: 'Rohit Sharma',
  openDetail: false,
}

export const argTypes = {
  parentName: { control: 'text' },
  openDetail: { control: 'boolean' },
}

function Detail({
  h,
  today,
  attIdx,
  setAttIdx,
  onBack,
}: {
  h: DisplayParentHomework
  today: Date
  attIdx: number
  setAttIdx: (i: number) => void
  onBack: () => void
}) {
  const att = h.attachments[attIdx] ?? h.attachments[0]
  return (
    <article className="px-4 py-5 sm:px-6 lg:p-7">
      <button type="button" onClick={onBack} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand-700 lg:hidden">
        <ArrowLeft className="size-4" /> All homework
      </button>

      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="brand">{h.subject}</Badge>
        <span className="text-xs text-muted">{h.className}</span>
      </div>
      <h2 className="mt-2.5 text-xl font-semibold leading-snug tracking-tight text-ink sm:text-2xl">{h.title}</h2>

      <dl className="mt-4 flex flex-wrap gap-x-8 gap-y-3 border-y border-line py-3.5 text-sm">
        <div>
          <dt className="text-xs text-muted">Due</dt>
          <dd className="mt-0.5 flex items-center gap-1.5 font-medium"><CalendarClock className="size-4 text-subtle" />{format(parseISO(h.dueDate), 'EEEE, d MMMM')}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Teacher</dt>
          <dd className="mt-0.5 flex items-center gap-1.5 font-medium"><UserRound className="size-4 text-subtle" />{h.teacherName}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Status</dt>
          <dd className="mt-0.5"><DueLabel date={h.dueDate} today={today} /></dd>
        </div>
      </dl>

      <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-ink-2">{h.description}</p>

      {att && (
        <div className="mt-7">
          {h.attachments.length > 1 && (
            <div className="mb-3 flex gap-2 overflow-x-auto">
              {h.attachments.map((a, i) => (
                <button
                  key={`${a.name}-${i}`}
                  type="button"
                  onClick={() => setAttIdx(i)}
                  className={`flex shrink-0 items-center gap-2 rounded-lg border px-3 py-1.5 text-[13px] transition-colors duration-150 ${i === attIdx ? 'border-brand-200 bg-brand-50 text-ink' : 'border-line text-ink-2 hover:bg-canvas'}`}
                >
                  <AttachmentIcon kind={a.kind} className="size-3.5" />
                  {KIND_LABEL[a.kind]}
                </button>
              ))}
            </div>
          )}
          <AttachmentViewer key={att.url} attachment={att} docTitle={h.title} docBody={h.description} />
          <p className="mt-2 text-xs text-muted">{att.name} · {att.size} · View only</p>
        </div>
      )}
    </article>
  )
}

function DueLabel({ date, today }: { date: string; today: Date }) {
  const d = differenceInCalendarDays(parseISO(date), today)
  if (d < 0) return <Badge tone="bad" dot>{Math.abs(d)} day{d === -1 ? '' : 's'} overdue</Badge>
  if (d <= 2) return <Badge tone="warn" dot>{d === 0 ? 'Due today' : d === 1 ? 'Due tomorrow' : 'Due in 2 days'}</Badge>
  return <span className="whitespace-nowrap text-xs text-muted">Due {format(parseISO(date), 'd MMM')}</span>
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`h-8 shrink-0 whitespace-nowrap rounded-full border px-3 text-[13px] transition-colors duration-150 ${on ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-surface text-ink-2 hover:bg-canvas'}`}
    >
      {children}
    </button>
  )
}
