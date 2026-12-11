import React, { useMemo, useState } from 'react'
import { Eye, Mail, Pencil, Phone, Plus, Trash2, UserRound } from 'lucide-react'

import { AppShell } from '../shared/edumanage/AppShell'
import { Avatar, Badge, Button, DetailList, EmptyState, Field, IconButton, PageHeader, SearchInput, Select, TextInput } from '../shared/edumanage/ui'
import { ConfirmDialog, Modal } from '../shared/edumanage/Modal'
import { ToastStack, useToasts } from '../shared/edumanage/Toast'
import { SUBJECTS, TEACHERS } from '../shared/edumanage/data'
import type { AdminPage, Teacher } from '../shared/edumanage/types'

type Props = Partial<typeof args> & {
  onNavigate?: (page: AdminPage) => void
  onLogout?: () => void
  onParentPortal?: () => void
}

export default function Teachers(props: Props) {
  const { openModal, onNavigate, onLogout, onParentPortal } = { ...args, ...props }
  const [teachers, setTeachers] = useState<Teacher[]>(TEACHERS)
  const [query, setQuery] = useState('')
  const [subject, setSubject] = useState('')
  const [editing, setEditing] = useState<Teacher | 'new' | null>(openModal === 'add' ? 'new' : null)
  const [viewing, setViewing] = useState<Teacher | null>(openModal === 'view' ? TEACHERS[0] : null)
  const [deleting, setDeleting] = useState<Teacher | null>(null)
  const { toasts, push, dismiss } = useToasts()

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return teachers.filter(
      (t) => (!subject || t.subject === subject) && (!q || [t.name, t.employeeId, t.email, t.mobile].join(' ').toLowerCase().includes(q)),
    )
  }, [teachers, query, subject])

  function save(values: Omit<Teacher, 'id'>) {
    // TODO: teacherService.create / teacherService.update once the API is connected.
    if (editing === 'new') {
      setTeachers((l) => [{ ...values, id: Date.now() }, ...l])
      push('success', 'Teacher added', `${values.name} · ${values.subject}`)
    } else if (editing) {
      setTeachers((l) => l.map((t) => (t.id === editing.id ? { ...editing, ...values } : t)))
      push('success', 'Changes saved', `${values.name}’s profile was updated.`)
    }
    setEditing(null)
  }

  return (
    <AppShell active="teachers" onNavigate={onNavigate} onLogout={onLogout} onParentPortal={onParentPortal}>
      <PageHeader
        title="Teachers"
        description={`${teachers.length} teaching staff across ${SUBJECTS.length} subjects`}
        actions={<Button onClick={() => setEditing('new')}><Plus className="size-4" /> Add teacher</Button>}
      />

      <div className="mt-6 overflow-hidden rounded-xl border border-line bg-surface">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <SearchInput value={query} onChange={setQuery} placeholder="Search by name, employee ID or email" className="sm:max-w-sm sm:flex-1" />
          <Select value={subject} onChange={(e) => setSubject(e.target.value)} className="sm:ml-auto sm:w-48" aria-label="Filter by subject">
            <option value="">All subjects</option>
            {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
          </Select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<UserRound className="size-5" />}
            title="No teachers match"
            body="Check the spelling or clear the subject filter."
            action={<Button variant="secondary" onClick={() => { setQuery(''); setSubject('') }}>Clear search</Button>}
          />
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
                  {filtered.map((t) => (
                    <tr key={t.id} className="transition-colors duration-150 hover:bg-canvas/60">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[12.5px] text-ink-2">{t.employeeId}</td>
                      <td className="px-3 py-3">
                        <button type="button" onClick={() => setViewing(t)} className="flex items-center gap-2.5 text-left">
                          <Avatar name={t.name} size="sm" />
                          <span className="whitespace-nowrap font-medium text-ink hover:text-brand-700">{t.name}</span>
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3"><Badge tone="brand">{t.subject}</Badge></td>
                      <td className="max-w-[240px] truncate px-3 py-3 text-ink-2">{t.email}</td>
                      <td className="whitespace-nowrap px-3 py-3 tabular-nums text-ink-2">{t.mobile}</td>
                      <td className="px-4 py-3"><RowActions onView={() => setViewing(t)} onEdit={() => setEditing(t)} onDelete={() => setDeleting(t)} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-line-2 md:hidden">
              {filtered.map((t) => (
                <li key={t.id} className="flex items-start gap-3 px-4 py-4">
                  <Avatar name={t.name} />
                  <div className="min-w-0 flex-1">
                    <button type="button" onClick={() => setViewing(t)} className="font-medium text-ink">{t.name}</button>
                    <p className="mt-0.5 text-xs text-muted"><span className="font-mono">{t.employeeId}</span> · {t.subject}</p>
                    <p className="mt-2 flex items-center gap-1.5 truncate text-[13px] text-ink-2"><Mail className="size-3.5 shrink-0 text-subtle" /><span className="truncate">{t.email}</span></p>
                    <p className="mt-1 flex items-center gap-1.5 text-[13px] text-ink-2"><Phone className="size-3.5 text-subtle" />{t.mobile}</p>
                  </div>
                  <RowActions onView={() => setViewing(t)} onEdit={() => setEditing(t)} onDelete={() => setDeleting(t)} />
                </li>
              ))}
            </ul>

            <div className="border-t border-line px-4 py-3 text-[13px] text-muted">Showing {filtered.length} of {teachers.length}</div>
          </>
        )}
      </div>

      <Modal open={editing !== null} onClose={() => setEditing(null)} title={editing === 'new' ? 'Add teacher' : 'Edit teacher'} size="md">
        {editing !== null && <TeacherForm initial={editing === 'new' ? undefined : editing} onCancel={() => setEditing(null)} onSave={save} />}
      </Modal>

      <Modal
        open={viewing !== null}
        onClose={() => setViewing(null)}
        title="Teacher profile"
        footer={viewing && (
          <>
            <Button variant="secondary" onClick={() => setViewing(null)}>Close</Button>
            <Button onClick={() => { setEditing(viewing); setViewing(null) }}><Pencil className="size-4" /> Edit</Button>
          </>
        )}
      >
        {viewing && (
          <>
            <div className="mb-6 flex items-center gap-4">
              <Avatar name={viewing.name} size="lg" />
              <div>
                <p className="text-lg font-semibold text-ink">{viewing.name}</p>
                <p className="text-sm text-muted">{viewing.subject} teacher</p>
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
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (!deleting) return
          setTeachers((l) => l.filter((t) => t.id !== deleting.id))
          push('info', 'Teacher removed', `${deleting.name} was deleted.`)
          setDeleting(null)
        }}
        title="Delete teacher?"
        confirmLabel="Delete teacher"
        body={deleting && <>Homework published by <strong className="font-semibold text-ink">{deleting.name}</strong> stays visible to parents. Their staff login is removed.</>}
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

function TeacherForm({ initial, onSave, onCancel }: { initial?: Teacher; onSave: (v: TeacherValues) => void; onCancel: () => void }) {
  const [v, setV] = useState<TeacherValues>(
    initial ? { ...initial } : { employeeId: 'EMP-1101', name: '', email: '', mobile: '', subject: '', joinedOn: new Date().toISOString().slice(0, 10) },
  )
  const [submitted, setSubmitted] = useState(false)
  const set = (k: keyof TeacherValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setV((p) => ({ ...p, [k]: e.target.value }))
  const errors: Partial<Record<keyof TeacherValues, string>> = {}
  if (!v.employeeId.trim()) errors.employeeId = 'Required'
  if (!v.name.trim()) errors.name = 'Required'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) errors.email = 'Enter a valid email'
  if (!/^\+?[\d\s]{10,15}$/.test(v.mobile.trim())) errors.mobile = 'Enter a 10-digit mobile number'
  if (!v.subject) errors.subject = 'Choose a subject'
  const err = (k: keyof TeacherValues) => (submitted ? errors[k] : undefined)

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); setSubmitted(true); if (!Object.keys(errors).length) onSave(v) }}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Employee ID" error={err('employeeId')}><TextInput value={v.employeeId} onChange={set('employeeId')} invalid={!!err('employeeId')} className="font-mono" /></Field>
        <Field label="Subject" error={err('subject')}>
          <Select value={v.subject} onChange={set('subject')} invalid={!!err('subject')}>
            <option value="">Select subject</option>
            {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
          </Select>
        </Field>
        <Field label="Full name" error={err('name')} className="sm:col-span-2"><TextInput value={v.name} onChange={set('name')} invalid={!!err('name')} placeholder="e.g. Priya Deshpande" /></Field>
        <Field label="Email" error={err('email')}><TextInput type="email" value={v.email} onChange={set('email')} invalid={!!err('email')} placeholder="name@greenfield.edu" /></Field>
        <Field label="Mobile number" error={err('mobile')}><TextInput value={v.mobile} onChange={set('mobile')} invalid={!!err('mobile')} inputMode="tel" placeholder="+91 98200 00000" /></Field>
      </div>
      <div className="-mx-5 -mb-5 mt-7 flex justify-end gap-2 border-t border-line px-5 py-3.5 sm:-mx-6 sm:px-6">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit">{initial ? 'Save changes' : 'Add teacher'}</Button>
      </div>
    </form>
  )
}
