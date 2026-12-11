import React, { useEffect, useRef, useState } from 'react'
import { AlertCircle, Loader2, UploadCloud, X } from 'lucide-react'
import { Button, Field, Select, TextArea, TextInput } from '../../shared/edumanage/ui'
import { AttachmentIcon } from '../../shared/edumanage/AttachmentViewer'
import { CLASSES, SUBJECTS } from '../../shared/edumanage/data'
import type { Attachment, AttachmentKind, Homework, Teacher } from '../../shared/edumanage/types'
import type { ApiHomework } from '../../shared/edumanage/api/services'

export type HomeworkFormAttachment = Attachment & {
  id?: number
  file?: File
}

export type HomeworkValues = {
  title: string
  description: string
  subject: string
  className: string
  dueDate: string
  teacherId?: number
  attachments: HomeworkFormAttachment[]
  removedAttachmentIds?: number[]
}

const MAX_MB = 20
const MAX_BYTES = MAX_MB * 1024 * 1024
const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.gif,.mp4,.webm,.mov,.avi,.mpeg,.mpg,application/pdf,image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm,video/quicktime,video/x-msvideo,video/mpeg'

const ALLOWED_EXT_MIMES: Record<string, { mimes: string[]; kind: AttachmentKind }> = {
  '.pdf': { mimes: ['application/pdf'], kind: 'pdf' },
  '.jpg': { mimes: ['image/jpeg'], kind: 'image' },
  '.jpeg': { mimes: ['image/jpeg'], kind: 'image' },
  '.png': { mimes: ['image/png'], kind: 'image' },
  '.webp': { mimes: ['image/webp'], kind: 'image' },
  '.gif': { mimes: ['image/gif'], kind: 'image' },
  '.mp4': { mimes: ['video/mp4'], kind: 'video' },
  '.webm': { mimes: ['video/webm'], kind: 'video' },
  '.mov': { mimes: ['video/quicktime'], kind: 'video' },
  '.avi': { mimes: ['video/x-msvideo'], kind: 'video' },
  '.mpeg': { mimes: ['video/mpeg'], kind: 'video' },
  '.mpg': { mimes: ['video/mpeg'], kind: 'video' },
}

function getFileExtension(name: string) {
  const dot = name.lastIndexOf('.')
  return dot === -1 ? '' : name.slice(dot).toLowerCase()
}

function toInitialFormState(
  initial?: Homework | ApiHomework,
  defaultTeacherId?: number | null,
): HomeworkValues {
  if (!initial) {
    return {
      title: '',
      description: '',
      subject: '',
      className: '',
      dueDate: '',
      teacherId: defaultTeacherId ?? undefined,
      attachments: [],
      removedAttachmentIds: [],
    }
  }

  if ('teacherId' in initial) {
    return {
      title: initial.title,
      description: initial.description,
      subject: initial.subject,
      className: initial.className,
      dueDate: initial.dueDate,
      teacherId: initial.teacherId ?? undefined,
      attachments: initial.attachments.map((a) => ({
        id: a.id,
        name: a.originalName,
        kind: a.kind,
        size: formatSize(a.sizeBytes),
        url: a.streamUrl,
      })),
      removedAttachmentIds: [],
    }
  }

  return {
    title: initial.title,
    description: initial.description,
    subject: initial.subject,
    className: initial.className,
    dueDate: initial.dueDate,
    attachments: initial.attachments,
    removedAttachmentIds: [],
  }
}

export function HomeworkForm({
  initial,
  liveMode = false,
  teachers = [],
  defaultTeacherId = null,
  teachersLoading = false,
  teachersNotice,
  submitting = false,
  serverError,
  serverFieldErrors,
  onSave,
  onCancel,
}: {
  initial?: Homework | ApiHomework
  liveMode?: boolean
  teachers?: Pick<Teacher, 'id' | 'employeeId' | 'name' | 'subject'>[]
  defaultTeacherId?: number | null
  teachersLoading?: boolean
  teachersNotice?: string | null
  submitting?: boolean
  serverError?: string | null
  serverFieldErrors?: Record<string, string> | null
  onSave: (v: HomeworkValues, publish: boolean) => void | Promise<void>
  onCancel: () => void
}) {
  const [v, setV] = useState<HomeworkValues>(() => toInitialFormState(initial, defaultTeacherId))
  const [submitted, setSubmitted] = useState(false)
  const [drag, setDrag] = useState(false)
  const [fileError, setFileError] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const objectUrlsRef = useRef<string[]>([])

  useEffect(() => {
    return () => {
      for (const url of objectUrlsRef.current) {
        URL.revokeObjectURL(url)
      }
    }
  }, [])

  const set = (k: 'title' | 'description' | 'subject' | 'className' | 'dueDate') =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setV((p) => ({ ...p, [k]: e.target.value }))

  const errors: Partial<Record<'title' | 'description' | 'subject' | 'className' | 'dueDate' | 'teacherId', string>> = {}
  if (!v.title.trim()) errors.title = 'Give the homework a title'
  if (v.description.trim().length < 10) errors.description = 'Add instructions for students (at least 10 characters)'
  if (!v.subject) errors.subject = 'Choose a subject'
  if (!v.className) errors.className = 'Choose a class'
  if (!v.dueDate) {
    errors.dueDate = 'Pick a due date'
  } else if (liveMode && !initial) {
    const today = new Date().toISOString().slice(0, 10)
    if (v.dueDate < today) errors.dueDate = 'Due date cannot be in the past'
  }
  if (liveMode && (!v.teacherId || !Number.isInteger(v.teacherId) || v.teacherId <= 0)) {
    errors.teacherId = 'Choose an assigned teacher'
  }

  const err = (k: keyof typeof errors) => (submitted ? errors[k] : undefined) || serverFieldErrors?.[k]

  function addFiles(files: FileList | null) {
    if (!files) return
    setFileError('')
    const next: HomeworkFormAttachment[] = []
    for (const f of Array.from(files)) {
      const ext = getFileExtension(f.name)
      const rule = ALLOWED_EXT_MIMES[ext]
      const mime = (f.type || '').toLowerCase()
      if (!rule || (mime && !rule.mimes.includes(mime))) {
        setFileError(`${f.name} isn’t a supported PDF, image, or video file.`)
        continue
      }
      if (f.size > MAX_BYTES) {
        setFileError(`${f.name} is larger than ${MAX_MB} MB.`)
        continue
      }
      const previewUrl = URL.createObjectURL(f)
      objectUrlsRef.current.push(previewUrl)
      next.push({
        name: f.name,
        kind: rule.kind,
        size: formatSize(f.size),
        url: previewUrl,
        file: f,
      })
    }
    if (next.length > 0) {
      setV((p) => ({ ...p, attachments: [...p.attachments, ...next] }))
    }
  }

  function removeAttachment(idx: number) {
    setV((p) => {
      const target = p.attachments[idx]
      if (!target) return p
      const nextRemoved =
        target.id !== undefined
          ? [...(p.removedAttachmentIds ?? []), target.id]
          : p.removedAttachmentIds
      return {
        ...p,
        attachments: p.attachments.filter((_, i) => i !== idx),
        removedAttachmentIds: nextRemoved,
      }
    })
  }

  function submit(publish: boolean) {
    setSubmitted(true)
    if (Object.keys(errors).length === 0) {
      void onSave(v, publish)
    }
  }

  const teacherOptions = [...teachers]
  if (
    initial &&
    'teacherId' in initial &&
    initial.teacher &&
    typeof initial.teacher === 'object' &&
    !teacherOptions.some((t) => t.id === initial.teacher?.id)
  ) {
    teacherOptions.unshift(initial.teacher)
  }

  const isPublished = initial?.status === 'published'

  return (
    <form noValidate onSubmit={(e) => { e.preventDefault(); submit(true) }}>
      {serverError && (
        <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-lg border border-danger/20 bg-danger-bg px-3.5 py-2.5 text-sm text-danger">
          <AlertCircle className="mt-0.5 size-4 shrink-0" />
          <span>{serverError}</span>
        </div>
      )}

      <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-3" disabled={submitting}>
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
        {liveMode && (
          <Field
            label="Assigned teacher"
            error={err('teacherId') || (teacherOptions.length === 0 && teachersNotice ? teachersNotice : undefined)}
            hint={teacherOptions.length > 0 && teachersNotice ? teachersNotice : undefined}
            className="sm:col-span-3"
          >
            <Select
              value={v.teacherId ? String(v.teacherId) : ''}
              onChange={(e) => {
                const nextId = e.target.value ? Number(e.target.value) : undefined
                setV((p) => ({ ...p, teacherId: nextId }))
              }}
              invalid={!!err('teacherId')}
              disabled={submitting || teachersLoading}
            >
              <option value="">
                {teachersLoading
                  ? 'Loading teachers…'
                  : teacherOptions.length === 0
                    ? 'No teachers available'
                    : 'Select teacher'}
              </option>
              {teacherOptions.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.subject} · {t.employeeId})
                </option>
              ))}
            </Select>
          </Field>
        )}
        <Field label="Description" error={err('description')} className="sm:col-span-3">
          <TextArea value={v.description} onChange={set('description')} invalid={!!err('description')} rows={4} placeholder="What should students do, and what should they bring?" />
        </Field>
      </fieldset>

      <div className="mt-5">
        <p className="mb-1.5 text-[13px] font-medium text-ink-2">Attachments</p>
        <button
          type="button"
          disabled={submitting}
          onClick={() => input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files) }}
          className={`flex w-full flex-col items-center rounded-lg border border-dashed px-4 py-6 text-center transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 ${drag ? 'border-brand-500 bg-brand-50' : 'border-line hover:border-brand-200 hover:bg-canvas'}`}
        >
          <UploadCloud className="size-6 text-brand-600" />
          <span className="mt-2 text-sm text-ink"><span className="font-medium text-brand-700">Choose files</span> or drag them here</span>
          <span className="mt-0.5 text-xs text-muted">PDF, images or video · up to {MAX_MB} MB each</span>
        </button>
        <input ref={input} type="file" accept={ACCEPT} multiple hidden onChange={(e) => { addFiles(e.target.files); e.target.value = '' }} />
        {fileError && <p className="mt-1.5 text-xs text-danger">{fileError}</p>}

        {v.attachments.length > 0 && (
          <ul className="mt-3 divide-y divide-line-2 rounded-lg border border-line">
            {v.attachments.map((a, idx) => (
              <li key={`${a.id ?? 'new'}-${a.name}-${idx}`} className="flex items-center gap-3 px-3 py-2.5">
                <AttachmentIcon kind={a.kind} />
                <span className="min-w-0 flex-1 truncate text-[13px] text-ink">{a.name}</span>
                <span className="text-xs text-muted">{a.size}</span>
                <button
                  type="button"
                  disabled={submitting}
                  aria-label={`Remove ${a.name}`}
                  onClick={() => removeAttachment(idx)}
                  className="grid size-6 place-items-center rounded text-subtle hover:bg-danger-bg hover:text-danger disabled:opacity-50"
                >
                  <X className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="-mx-5 -mb-5 mt-7 flex flex-wrap items-center justify-end gap-2 border-t border-line px-5 py-3.5 sm:-mx-6 sm:px-6">
        <Button variant="ghost" onClick={onCancel} disabled={submitting} className="mr-auto">Cancel</Button>
        {!isPublished && (
          <Button variant="secondary" disabled={submitting} onClick={() => submit(false)}>
            Save draft
          </Button>
        )}
        <Button type="submit" disabled={submitting}>
          {submitting && <Loader2 className="size-4 animate-spin" />}
          {submitting ? 'Saving…' : isPublished ? 'Save changes' : 'Publish to parents'}
        </Button>
      </div>
    </form>
  )
}

function formatSize(bytes: number) {
  return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}
