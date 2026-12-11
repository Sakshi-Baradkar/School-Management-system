import React, { useMemo, useState } from 'react'
import { Download, Eye, MapPin, Pencil, Phone, Plus, Trash2, Users } from 'lucide-react'

import { AppShell } from '../shared/edumanage/AppShell'
import { Avatar, Badge, Button, DetailList, EmptyState, IconButton, PageHeader, SearchInput, Select } from '../shared/edumanage/ui'
import { ConfirmDialog, Modal } from '../shared/edumanage/Modal'
import { ToastStack, useToasts } from '../shared/edumanage/Toast'
import { CLASSES, SECTIONS, STUDENTS } from '../shared/edumanage/data'
import type { AdminPage, Student } from '../shared/edumanage/types'
import { StudentForm } from './components/StudentForm'

type Props = Partial<typeof args> & {
  onNavigate?: (page: AdminPage) => void
  onLogout?: () => void
  onParentPortal?: () => void
}

export default function Students(props: Props) {
  const { state, openModal, onNavigate, onLogout, onParentPortal } = { ...args, ...props }
  const [students, setStudents] = useState<Student[]>(state === 'empty' ? [] : STUDENTS)
  const [query, setQuery] = useState('')
  const [cls, setCls] = useState('')
  const [section, setSection] = useState('')
  const [editing, setEditing] = useState<Student | 'new' | null>(openModal === 'add' ? 'new' : null)
  const [viewing, setViewing] = useState<Student | null>(openModal === 'view' ? STUDENTS[0] : null)
  const [deleting, setDeleting] = useState<Student | null>(null)
  const { toasts, push, dismiss } = useToasts()

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return students.filter((s) => {
      if (cls && s.className !== cls) return false
      if (section && s.section !== section) return false
      if (!q) return true
      return [s.firstName, s.lastName, s.admissionNo, s.parentName, s.parentMobile].join(' ').toLowerCase().includes(q)
    })
  }, [students, query, cls, section])

  const hasFilters = query || cls || section

  function save(values: Omit<Student, 'id'>) {
    // TODO: studentService.create / studentService.update once the API is connected.
    if (editing === 'new') {
      setStudents((list) => [{ ...values, id: Date.now() }, ...list])
      push('success', 'Student added', `${values.firstName} ${values.lastName} · ${values.className}-${values.section}`)
    } else if (editing) {
      setStudents((list) => list.map((s) => (s.id === editing.id ? { ...editing, ...values } : s)))
      push('success', 'Changes saved', `${values.firstName} ${values.lastName}’s record was updated.`)
    }
    setEditing(null)
  }

  function confirmDelete() {
    if (!deleting) return
    setStudents((list) => list.filter((s) => s.id !== deleting.id))
    push('info', 'Student removed', `${deleting.firstName} ${deleting.lastName} was deleted.`)
    setDeleting(null)
  }

  return (
    <AppShell active="students" onNavigate={onNavigate} onLogout={onLogout} onParentPortal={onParentPortal}>
      <PageHeader
        title="Students"
        description={`${students.length} students enrolled across ${CLASSES.length} classes`}
        actions={
          <>
            <Button variant="secondary" onClick={() => push('info', 'Export started', 'Your CSV will be ready shortly.')}>
              <Download className="size-4" /> Export
            </Button>
            <Button onClick={() => setEditing('new')}>
              <Plus className="size-4" /> Add student
            </Button>
          </>
        }
      />

      <div className="mt-6 overflow-hidden rounded-xl border border-line bg-surface">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-line p-4 md:flex-row md:items-center">
          <SearchInput value={query} onChange={setQuery} placeholder="Search by name, admission no. or parent" className="md:max-w-sm md:flex-1" />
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

        {filtered.length === 0 ? (
          students.length === 0 ? (
            <EmptyState
              icon={<Users className="size-5" />}
              title="No students yet"
              body="Add your first student to start building class lists and sharing homework with parents."
              action={<Button onClick={() => setEditing('new')}><Plus className="size-4" /> Add student</Button>}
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
                  {filtered.map((s) => (
                    <tr key={s.id} className="transition-colors duration-150 hover:bg-canvas/60">
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-[12.5px] text-ink-2">{s.admissionNo}</td>
                      <td className="px-3 py-3">
                        <button type="button" onClick={() => setViewing(s)} className="flex items-center gap-2.5 text-left">
                          <Avatar name={`${s.firstName} ${s.lastName}`} size="sm" />
                          <span className="whitespace-nowrap font-medium text-ink hover:text-brand-700">{s.firstName} {s.lastName}</span>
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3"><Badge tone="brand">{s.className.replace('Class ', '')}-{s.section}</Badge></td>
                      <td className="whitespace-nowrap px-3 py-3 text-ink-2">{s.parentName}</td>
                      <td className="whitespace-nowrap px-3 py-3 tabular-nums text-ink-2">{s.parentMobile}</td>
                      <td className="max-w-[220px] truncate px-3 py-3 text-muted" title={s.address}>{s.address}</td>
                      <td className="px-4 py-3">
                        <RowActions onView={() => setViewing(s)} onEdit={() => setEditing(s)} onDelete={() => setDeleting(s)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile / tablet list */}
            <ul className="divide-y divide-line-2 lg:hidden">
              {filtered.map((s) => (
                <li key={s.id} className="flex items-start gap-3 px-4 py-4">
                  <Avatar name={`${s.firstName} ${s.lastName}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <button type="button" onClick={() => setViewing(s)} className="font-medium text-ink">{s.firstName} {s.lastName}</button>
                      <Badge tone="brand">{s.className.replace('Class ', '')}-{s.section}</Badge>
                    </div>
                    <p className="mt-0.5 font-mono text-xs text-muted">{s.admissionNo}</p>
                    <p className="mt-2 flex items-center gap-1.5 text-[13px] text-ink-2"><Phone className="size-3.5 text-subtle" />{s.parentName} · {s.parentMobile}</p>
                    <p className="mt-1 flex items-start gap-1.5 text-[13px] text-muted"><MapPin className="mt-0.5 size-3.5 shrink-0 text-subtle" /><span className="line-clamp-1">{s.address}</span></p>
                  </div>
                  <RowActions onView={() => setViewing(s)} onEdit={() => setEditing(s)} onDelete={() => setDeleting(s)} />
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-[13px] text-muted">
              <span>Showing {filtered.length} of {students.length}{hasFilters ? ' (filtered)' : ''}</span>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm" disabled>Previous</Button>
                <Button variant="secondary" size="sm" disabled>Next</Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Add / edit */}
      <Modal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'Add student' : 'Edit student'}
        description={editing === 'new' ? 'Parents get portal access with the mobile number you enter.' : undefined}
        size="lg"
      >
        {editing !== null && (
          <StudentForm initial={editing === 'new' ? undefined : editing} onCancel={() => setEditing(null)} onSave={save} />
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
              <Button onClick={() => { setEditing(viewing); setViewing(null) }}><Pencil className="size-4" /> Edit</Button>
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
                <p className="text-sm text-muted">{viewing.className} · Section {viewing.section}</p>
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
        onClose={() => setDeleting(null)}
        onConfirm={confirmDelete}
        title="Delete student?"
        confirmLabel="Delete student"
        body={deleting && <>This removes <strong className="font-semibold text-ink">{deleting.firstName} {deleting.lastName}</strong> ({deleting.admissionNo}) and their parent’s portal access. This can’t be undone.</>}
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
