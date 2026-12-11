import React, { useState } from 'react'
import { Button, Field, Select, TextArea, TextInput } from '../../shared/edumanage/ui'
import { CLASSES, SECTIONS } from '../../shared/edumanage/data'
import type { Student } from '../../shared/edumanage/types'

type Values = Omit<Student, 'id'>

const EMPTY: Values = {
  admissionNo: 'GPS-2025-0451',
  firstName: '',
  lastName: '',
  className: '',
  section: '',
  parentName: '',
  parentMobile: '',
  address: '',
  admittedOn: new Date().toISOString().slice(0, 10),
}

export function StudentForm({ initial, onSave, onCancel }: { initial?: Student; onSave: (v: Values) => void; onCancel: () => void }) {
  const [v, setV] = useState<Values>(initial ? { ...initial } : EMPTY)
  const [submitted, setSubmitted] = useState(false)
  const set = (k: keyof Values) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setV((prev) => ({ ...prev, [k]: e.target.value }))

  const errors: Partial<Record<keyof Values, string>> = {}
  if (!v.admissionNo.trim()) errors.admissionNo = 'Required'
  if (!v.firstName.trim()) errors.firstName = 'Required'
  if (!v.lastName.trim()) errors.lastName = 'Required'
  if (!v.className) errors.className = 'Choose a class'
  if (!v.section) errors.section = 'Choose a section'
  if (!v.parentName.trim()) errors.parentName = 'Required'
  if (!/^\+?[\d\s]{10,15}$/.test(v.parentMobile.trim())) errors.parentMobile = 'Enter a 10-digit mobile number'
  if (!v.address.trim()) errors.address = 'Required'
  const err = (k: keyof Values) => (submitted ? errors[k] : undefined)

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        setSubmitted(true)
        if (Object.keys(errors).length === 0) onSave(v)
      }}
    >
      <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-[13px] font-semibold text-ink">Student</legend>
        <Field label="Admission number" error={err('admissionNo')}>
          <TextInput value={v.admissionNo} onChange={set('admissionNo')} invalid={!!err('admissionNo')} className="font-mono" />
        </Field>
        <div className="hidden sm:block" />
        <Field label="First name" error={err('firstName')}>
          <TextInput value={v.firstName} onChange={set('firstName')} invalid={!!err('firstName')} placeholder="e.g. Aarav" />
        </Field>
        <Field label="Last name" error={err('lastName')}>
          <TextInput value={v.lastName} onChange={set('lastName')} invalid={!!err('lastName')} placeholder="e.g. Sharma" />
        </Field>
        <Field label="Class" error={err('className')}>
          <Select value={v.className} onChange={set('className')} invalid={!!err('className')}>
            <option value="">Select class</option>
            {CLASSES.map((c) => <option key={c}>{c}</option>)}
          </Select>
        </Field>
        <Field label="Section" error={err('section')}>
          <Select value={v.section} onChange={set('section')} invalid={!!err('section')}>
            <option value="">Select section</option>
            {SECTIONS.map((s) => <option key={s} value={s}>Section {s}</option>)}
          </Select>
        </Field>
      </fieldset>

      <fieldset className="mt-7 grid grid-cols-1 gap-4 border-t border-line pt-6 sm:grid-cols-2">
        <legend className="sr-only">Parent</legend>
        <p className="-mt-1 text-[13px] font-semibold text-ink sm:col-span-2">Parent or guardian</p>
        <Field label="Parent name" error={err('parentName')}>
          <TextInput value={v.parentName} onChange={set('parentName')} invalid={!!err('parentName')} />
        </Field>
        <Field label="Parent mobile" error={err('parentMobile')} hint="Used to sign in to the Parent Portal">
          <TextInput value={v.parentMobile} onChange={set('parentMobile')} invalid={!!err('parentMobile')} inputMode="tel" placeholder="+91 98200 00000" />
        </Field>
        <Field label="Address" error={err('address')} className="sm:col-span-2">
          <TextArea value={v.address} onChange={set('address')} invalid={!!err('address')} rows={2} className="min-h-20" />
        </Field>
      </fieldset>

      <div className="-mx-5 -mb-5 mt-7 flex justify-end gap-2 border-t border-line px-5 py-3.5 sm:-mx-6 sm:px-6">
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        <Button type="submit">{initial ? 'Save changes' : 'Add student'}</Button>
      </div>
    </form>
  )
}
