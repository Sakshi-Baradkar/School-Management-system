import React, { useRef, useState } from 'react'
import { UploadCloud, X } from 'lucide-react'
import { Button, Field, Select, TextArea, TextInput } from '../../shared/edumanage/ui'
import { AttachmentIcon } from '../../shared/edumanage/AttachmentViewer'
import { CLASSES, SUBJECTS } from '../../shared/edumanage/data'
import type { Attachment, AttachmentKind, Homework } from '../../shared/edumanage/types'

export type HomeworkValues = Pick<Homework, 'title' | 'description' | 'subject' | 'className' | 'dueDate' | 'attachments'>

const MAX_MB = 50
const ACCEPT = 'application/pdf,image/*,video/*'

export function HomeworkForm({
  initial,
  onSave,
  onCancel,
}: {
  initial?: Homework
  onSave: (v: HomeworkValues, publish: boolean) => void
  onCancel: () => void
}) {
  const [v, setV] = useState<HomeworkValues>(
    initial
      ? { title: initial.title, description: initial.description, subject: initial.subject, className: initial.className, dueDate: initial.dueDate, attachments: initial.attachments }
      : { title: '', description: '', subject: '', className: '', dueDate: '', attachments: [] },
  )
  const [submitted, setSubmitted] = useState(false)
  const [drag, setDrag] = useState(false)
  const [fileError, setFileError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const set = (k: keyof HomeworkValues) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV((p) => ({ ...p, [k]: e.target.value }))

  const errors: Partial<Record<keyof HomeworkValues, string>> = {}
  if (!v.title.trim()) errors.title = 'Give the homework a title'
  if (v.description.trim().length < 10) errors.description = 'Add instructions for students (at least 10 characters)'
  if (!v.subject) errors.subject = 'Choose a subject'
  if (!v.className) errors.className = 'Choose a class'
  if (!v.dueDate) errors.dueDate = 'Pick a due date'
  const err = (k: keyof HomeworkValues) => (submitted ? errors[k] : undefined)

  function addFiles(files: FileList | null) {
    if (!files) return
    setFileError('')
    const next: Attachment[] = []
    for (const f of Array.from(files)) {
      const kind: AttachmentKind | null = f.type === 'application/pdf' ? 'pdf' : f.type.startsWith('image/') ? 'image' : f.type.startsWith('video/') ? 'video' : null
      if (!kind) { setFileError(`${f.name} isn’t a PDF, image or video.`); continue }
      if (f.size > MAX_MB * 1024 * 1024) { setFileError(`${f.name} is larger than ${MAX_MB} MB.`); continue }
      // Local object URL for preview; the real upload happens via homeworkService.uploadAttachment.
      next.push({ name: f.name, kind, size: formatSize(f.size), url: URL.createObjectURL(f) })
    }
    setV((p) => ({ ...p, attachments: [...p.attachments, ...next] }))
  }

  function submit(publish: boolean) {
    setSubmitted(true)
    if (Object.keys(errors).length === 0) onSave(v, publish)
  }

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); submit(true) }}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Field label="Title" error={err('title')} className="sm:col-span-3">
          <TextInput value={v.title} onChange={set('title')} invalid={!!err('title')} placeholder="e.g. Fractions practice — worksheet 5" />
        </Field>
        <Field label="Subject" error={err('subject')}>
          <Select value={v.subject} onChange={set('subject')} invalid={!!err('subject')}>
            <option value="">Select</option>
            {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
          </Select>
        </Field>
        <Field label="Class" error={err('className')}>
          <Select value={v.className} onChange={set('className')} invalid={!!err('className')}>
            <option value="">Select</option>
            {CLASSES.map((c) => <option key={c}>{c}</option>)}
          </Select>
        </Field>
        <Field label="Due date" error={err('dueDate')}>
          <TextInput type="date" value={v.dueDate} onChange={set('dueDate')} invalid={!!err('dueDate')} />
        </Field>
        <Field label="Description" error={err('description')} className="sm:col-span-3">
          <TextArea value={v.description} onChange={set('description')} invalid={!!err('description')} rows={4} placeholder="What should students do, and what should they bring?" />
        </Field>
      </div>

      <div className="mt-5">
        <p className="mb-1.5 text-[13px] font-medium text-ink-2">Attachments</p>
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files) }}
          className={`flex w-full flex-col items-center rounded-lg border border-dashed px-4 py-6 text-center transition-colors duration-150 ${drag ? 'border-brand-500 bg-brand-50' : 'border-line hover:border-brand-200 hover:bg-canvas'}`}
        >
          <UploadCloud className="size-6 text-brand-600" />
          <span className="mt-2 text-sm text-ink"><span className="font-medium text-brand-700">Choose files</span> or drag them here</span>
          <span className="mt-0.5 text-xs text-muted">PDF, images or video · up to {MAX_MB} MB each</span>
        </button>
        <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
        {fileError && <p className="mt-1.5 text-xs text-danger">{fileError}</p>}

        {v.attachments.length > 0 && (
          <ul className="mt-3 divide-y divide-line-2 rounded-lg border border-line">
            {v.attachments.map((a) => (
              <li key={a.name} className="flex items-center gap-3 px-3 py-2.5">
                <AttachmentIcon kind={a.kind} />
                <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{a.name}</span>
                <span className="text-xs text-muted">{a.size}</span>
                <button
                  type="button"
                  aria-label={`Remove ${a.name}`}
                  onClick={() => setV((p) => ({ ...p, attachments: p.attachments.filter((x) => x.name !== a.name) }))}
                  className="grid size-6 place-items-center rounded text-subtle hover:bg-danger-bg hover:text-danger"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="-mx-5 -mb-5 mt-7 flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3.5 sm:-mx-6 sm:px-6">
        <Button variant="ghost" onClick={onCancel} className="mr-auto">Cancel</Button>
        <Button variant="secondary" onClick={() => submit(false)}>Save draft</Button>
        <Button type="submit">{initial?.status === 'published' ? 'Save changes' : 'Publish to parents'}</Button>
      </div>
    </form>
  )
}

function formatSize(bytes: number) {
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}
