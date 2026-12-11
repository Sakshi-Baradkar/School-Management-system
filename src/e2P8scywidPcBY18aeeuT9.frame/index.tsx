import React, { useMemo, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { BookOpenCheck, CalendarClock, Eye, Paperclip, Pencil, Plus, Send, Trash2 } from 'lucide-react'

import { AppShell } from '../shared/edumanage/AppShell'
import { Button, EmptyState, IconButton, PageHeader, SearchInput, Select } from '../shared/edumanage/ui'
import { ConfirmDialog, Modal } from '../shared/edumanage/Modal'
import { ToastStack, useToasts } from '../shared/edumanage/Toast'
import { StatusBadge } from '../shared/edumanage/StatusBadge'
import { AttachmentIcon, AttachmentViewer } from '../shared/edumanage/AttachmentViewer'
import { CLASSES, HOMEWORK, SUBJECTS } from '../shared/edumanage/data'
import type { AdminPage, Homework, HomeworkStatus } from '../shared/edumanage/types'
import { HomeworkForm, type HomeworkValues } from './components/HomeworkForm'

type Props = Partial<typeof args> & {
  onNavigate?: (page: AdminPage) => void
  onLogout?: () => void
  onParentPortal?: () => void
}

type Tab = 'all' | HomeworkStatus

export default function HomeworkPage(props: Props) {
  const { openModal, onNavigate, onLogout, onParentPortal } = { ...args, ...props }
  const [items, setItems] = useState<Homework[]>(HOMEWORK)
  const [tab, setTab] = useState<Tab>('all')
  const [query, setQuery] = useState('')
  const [subject, setSubject] = useState('')
  const [cls, setCls] = useState('')
  const [editing, setEditing] = useState<Homework | 'new' | null>(openModal === 'create' ? 'new' : null)
  const [previewing, setPreviewing] = useState<Homework | null>(openModal === 'preview' ? HOMEWORK[2] : null)
  const [activeAtt, setActiveAtt] = useState(0)
  const [deleting, setDeleting] = useState<Homework | null>(null)
  const { toasts, push, dismiss } = useToasts()

  const counts = useMemo(
    () => ({
      all: items.length,
      published: items.filter((h) => h.status === 'published').length,
      draft: items.filter((h) => h.status === 'draft').length,
      overdue: items.filter((h) => h.status === 'overdue').length,
    }),
    [items],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter(
      (h) =>
        (tab === 'all' || h.status === tab) &&
        (!subject || h.subject === subject) &&
        (!cls || h.className === cls) &&
        (!q || `${h.title} ${h.teacher}`.toLowerCase().includes(q)),
    )
  }, [items, tab, query, subject, cls])

  function save(values: HomeworkValues, publish: boolean) {
    // TODO: homeworkService.create/update, then uploadAttachment for each new file, then publish.
    const status: HomeworkStatus = publish ? 'published' : 'draft'
    if (editing === 'new') {
      setItems((l) => [{ ...values, id: Date.now(), status, teacher: 'Anita Raghavan', createdAt: new Date().toISOString().slice(0, 10) }, ...l])
    } else if (editing) {
      setItems((l) => l.map((h) => (h.id === editing.id ? { ...h, ...values, status: publish ? 'published' : h.status } : h)))
    }
    push('success', publish ? 'Homework published' : 'Draft saved', publish ? `Parents of ${values.className} can now see “${values.title}”.` : values.title)
    setEditing(null)
  }

  function publish(h: Homework) {
    setItems((l) => l.map((x) => (x.id === h.id ? { ...x, status: 'published' } : x)))
    push('success', 'Homework published', `Parents of ${h.className} can now see it.`)
  }

  const TABS: { id: Tab; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'published', label: 'Published' },
    { id: 'draft', label: 'Drafts' },
    { id: 'overdue', label: 'Overdue' },
  ]

  return (
    <AppShell active="homework" onNavigate={onNavigate} onLogout={onLogout} onParentPortal={onParentPortal}>
      <PageHeader
        title="Homework"
        description="Create assignments, attach worksheets and videos, and publish to parents."
        actions={<Button onClick={() => setEditing('new')}><Plus className="size-4" /> New homework</Button>}
      />

      {/* Status tabs */}
      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => {
          const on = tab === t.id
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
              <span className={`rounded-full px-1.5 text-[11px] tabular-nums ${on ? 'bg-brand-50 text-brand-700' : 'bg-line-2 text-muted'}`}>{counts[t.id]}</span>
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
        {filtered.length === 0 ? (
          <EmptyState
            icon={<BookOpenCheck className="size-5" />}
            title="Nothing here"
            body="No homework matches these filters."
            action={<Button variant="secondary" onClick={() => { setQuery(''); setSubject(''); setCls(''); setTab('all') }}>Reset filters</Button>}
          />
        ) : (
          <ul className="divide-y divide-line-2">
            {filtered.map((h) => (
              <li key={h.id} className="flex flex-col gap-3 px-4 py-4 sm:px-5 md:flex-row md:items-center md:gap-6">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                    <button type="button" onClick={() => { setPreviewing(h); setActiveAtt(0) }} className="text-left text-[15px] font-medium text-ink hover:text-brand-700">
                      {h.title}
                    </button>
                    <StatusBadge status={h.status} />
                  </div>
                  <p className="mt-1 line-clamp-1 text-[13px] text-muted">{h.description}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-2">
                    <span className="font-medium">{h.subject}</span>
                    <span>{h.className}</span>
                    <span className="text-muted">{h.teacher}</span>
                    {h.attachments.length > 0 && (
                      <span className="inline-flex items-center gap-1.5 text-muted">
                        <Paperclip className="size-3.5" />
                        {h.attachments.map((a) => <AttachmentIcon key={a.name} kind={a.kind} className="size-3.5" />)}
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
                    {h.status === 'draft' ? (
                      <Button size="sm" variant="secondary" onClick={() => publish(h)} className="mr-1">
                        <Send className="size-3.5" /> Publish
                      </Button>
                    ) : (
                      <IconButton label="Preview as parent" onClick={() => { setPreviewing(h); setActiveAtt(0) }}><Eye className="size-4" /></IconButton>
                    )}
                    <IconButton label="Edit" onClick={() => setEditing(h)}><Pencil className="size-4" /></IconButton>
                    <IconButton label="Delete" onClick={() => setDeleting(h)} className="hover:bg-danger-bg hover:text-danger"><Trash2 className="size-4" /></IconButton>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Create / edit */}
      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'New homework' : 'Edit homework'} size="lg">
        {editing !== null && (
          <HomeworkForm initial={editing === 'new' ? undefined : editing} onCancel={() => setEditing(null)} onSave={save} />
        )}
      </Modal>

      {/* Preview */}
      <Modal
        open={previewing !== null}
        onClose={() => setPreviewing(null)}
        title={previewing?.title ?? ''}
        description={previewing ? `${previewing.subject} · ${previewing.className} · Due ${format(parseISO(previewing.dueDate), 'd MMM yyyy')}` : undefined}
        size="xl"
      >
        {previewing && (
          <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
            <div className="min-w-0">
              {previewing.attachments[activeAtt] ? (
                <AttachmentViewer attachment={previewing.attachments[activeAtt]} docTitle={previewing.title} docBody={previewing.description} />
              ) : (
                <p className="rounded-lg bg-canvas px-4 py-10 text-center text-sm text-muted">No attachments on this homework.</p>
              )}
            </div>
            <aside>
              <p className="text-sm leading-relaxed text-ink-2">{previewing.description}</p>
              {previewing.attachments.length > 0 && (
                <ul className="mt-5 space-y-1.5">
                  {previewing.attachments.map((a, i) => (
                    <li key={a.name}>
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
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return
          setItems((l) => l.filter((h) => h.id !== deleting.id))
          push('info', 'Homework deleted', deleting.title)
          setDeleting(null)
        }}
        title="Delete homework?"
        confirmLabel="Delete"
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
