import React, { useMemo, useState } from 'react'
import { differenceInCalendarDays, format, parseISO } from 'date-fns'
import { ArrowLeft, BookOpen, CalendarClock, GraduationCap, LogOut, Paperclip, UserRound } from 'lucide-react'

import { Avatar, Badge, EmptyState, SearchInput, Select } from '../shared/edumanage/ui'
import { AttachmentIcon, AttachmentViewer, KIND_LABEL } from '../shared/edumanage/AttachmentViewer'
import { HOMEWORK, SCHOOL_NAME, SUBJECTS } from '../shared/edumanage/data'
import type { Homework } from '../shared/edumanage/types'

type Props = Partial<typeof args> & { onExit?: () => void }

const TODAY = parseISO('2025-03-11')
const CHILDREN = [
  { name: 'Aarav Sharma', className: 'Class 8', section: 'A' },
  { name: 'Meera Sharma', className: 'Class 6', section: 'B' },
]

export default function ParentPortal(props: Props) {
  const { parentName, openDetail, onExit } = { ...args, ...props }
  const visible = HOMEWORK.filter((h) => h.status !== 'draft') // parents never see drafts
  const [query, setQuery] = useState('')
  const [subject, setSubject] = useState('')
  const [cls, setCls] = useState('')
  const [selectedId, setSelectedId] = useState<number | null>(openDetail ? 3 : null)
  const [attIdx, setAttIdx] = useState(0)

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return visible
      .filter((h) => (!subject || h.subject === subject) && (!cls || h.className === cls) && (!q || `${h.title} ${h.description}`.toLowerCase().includes(q)))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  }, [query, subject, cls])

  const selected = visible.find((h) => h.id === selectedId) ?? null
  const desktopSelected = selected ?? list[0] ?? null
  const classOptions = Array.from(new Set(visible.map((h) => h.className))).sort()

  function open(h: Homework) {
    setSelectedId(h.id)
    setAttIdx(0)
  }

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
            <span className="hidden items-center gap-2 sm:flex">
              <Avatar name={parentName} size="sm" />
              <span className="text-[13px] font-medium">{parentName}</span>
            </span>
            <button type="button" onClick={onExit} aria-label="Sign out" className="grid size-9 place-items-center rounded-lg text-muted transition-colors duration-150 hover:bg-canvas hover:text-ink">
              <LogOut className="size-4.5" />
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex min-h-0 w-full max-w-[1240px] flex-1 flex-col lg:flex-row lg:gap-6 lg:px-6 lg:py-6">
        {/* List column */}
        <section className={`min-h-0 flex-col lg:flex lg:w-[400px] lg:shrink-0 ${selected ? 'hidden' : 'flex'} flex-1 lg:flex-none`}>
          <div className="px-4 pt-5 sm:px-6 lg:px-0 lg:pt-0">
            <h1 className="text-xl font-semibold tracking-tight">Homework</h1>
            <p className="mt-0.5 text-sm text-muted">For {CHILDREN.map((c) => c.name.split(' ')[0]).join(' and ')}</p>

            <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
              <Chip on={!cls} onClick={() => setCls('')}>All</Chip>
              {CHILDREN.map((c) => (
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

          <div className="mt-4 min-h-0 flex-1 overflow-y-auto border-t border-line bg-surface lg:rounded-xl lg:border">
            {list.length === 0 ? (
              <EmptyState icon={<BookOpen className="size-5" />} title="No homework found" body="Try another subject or clear your search." />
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
                          <DueLabel date={h.dueDate} />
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
        </section>

        {/* Detail column */}
        <section className={`min-h-0 flex-1 overflow-y-auto bg-surface lg:block lg:rounded-xl lg:border lg:border-line ${selected ? 'block' : 'hidden'}`}>
          {desktopSelected && (
            <Detail
              h={desktopSelected}
              attIdx={attIdx}
              setAttIdx={setAttIdx}
              onBack={() => setSelectedId(null)}
            />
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

function Detail({ h, attIdx, setAttIdx, onBack }: { h: Homework; attIdx: number; setAttIdx: (i: number) => void; onBack: () => void }) {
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
          <dd className="mt-0.5 flex items-center gap-1.5 font-medium"><UserRound className="size-4 text-subtle" />{h.teacher}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted">Status</dt>
          <dd className="mt-0.5"><DueLabel date={h.dueDate} /></dd>
        </div>
      </dl>

      <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-ink-2">{h.description}</p>

      {att && (
        <div className="mt-7">
          {h.attachments.length > 1 && (
            <div className="mb-3 flex gap-2 overflow-x-auto">
              {h.attachments.map((a, i) => (
                <button
                  key={a.name}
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
          <AttachmentViewer key={att.name} attachment={att} docTitle={h.title} docBody={h.description} />
          <p className="mt-2 text-xs text-muted">{att.name} · {att.size} · View only</p>
        </div>
      )}
    </article>
  )
}

function DueLabel({ date }: { date: string }) {
  const d = differenceInCalendarDays(parseISO(date), TODAY)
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
