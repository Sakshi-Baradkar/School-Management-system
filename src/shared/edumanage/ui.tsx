import React from 'react'
import { Search, X } from 'lucide-react'
import { twMerge } from 'tailwind-merge'

/* ---------- Button ---------- */
type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?: 'sm' | 'md'
}
export function Button({ variant = 'primary', size = 'md', className, ...rest }: ButtonProps) {
  const base =
    'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/20'
  const sizes = { sm: 'h-8 px-3 text-[13px]', md: 'h-10 px-4 text-sm' }
  const variants = {
    primary: 'bg-brand-600 text-white hover:bg-brand-700',
    secondary: 'border border-line bg-surface text-ink-2 hover:bg-canvas hover:text-ink',
    ghost: 'text-ink-2 hover:bg-canvas hover:text-ink',
    danger: 'bg-danger text-white hover:bg-[#b91c1c]',
  }
  return <button type="button" className={twMerge(base, sizes[size], variants[variant], className)} {...rest} />
}

/* ---------- IconButton ---------- */
export function IconButton({ className, label, ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={twMerge(
        'grid size-8 shrink-0 place-items-center rounded-md text-muted transition-colors duration-150 hover:bg-canvas hover:text-ink',
        className,
      )}
      {...rest}
    />
  )
}

/* ---------- Badge ---------- */
const tones = {
  ok: 'bg-ok-bg text-ok',
  warn: 'bg-warn-bg text-warn',
  bad: 'bg-bad-bg text-bad',
  neutral: 'bg-line-2 text-ink-2',
  brand: 'bg-brand-50 text-brand-700',
}
export function Badge({ tone = 'neutral', dot, children }: { tone?: keyof typeof tones; dot?: boolean; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

/* ---------- Avatar ---------- */
const avatarColors = ['bg-brand-100 text-brand-700', 'bg-ok-bg text-ok', 'bg-warn-bg text-warn', 'bg-[#f1ecfd] text-[#6d4bd1]', 'bg-bad-bg text-bad']
export function Avatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' | 'lg' }) {
  const initials = name.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase()
  const color = avatarColors[name.length % avatarColors.length]
  const s = { sm: 'size-7 text-[11px]', md: 'size-9 text-xs', lg: 'size-14 text-lg' }[size]
  return <span className={`grid shrink-0 place-items-center rounded-full font-semibold ${s} ${color}`}>{initials}</span>
}

/* ---------- SearchInput ---------- */
export function SearchInput({ value, onChange, placeholder, className }: { value: string; onChange: (v: string) => void; placeholder: string; className?: string }) {
  return (
    <div className={twMerge('relative', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="h-10 w-full rounded-lg border border-line bg-surface pl-9 pr-8 text-sm text-ink outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-subtle focus:border-brand-500 focus:ring-4 focus:ring-brand-500/15"
      />
      {value && (
        <button type="button" aria-label="Clear search" onClick={() => onChange('')} className="absolute right-2 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded text-subtle hover:text-ink">
          <X className="size-3.5" />
        </button>
      )}
    </div>
  )
}

/* ---------- Form fields ---------- */
const inputCls =
  'w-full rounded-lg border bg-surface px-3 text-sm text-ink outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-subtle focus:ring-4'
const okCls = 'border-line focus:border-brand-500 focus:ring-brand-500/15'
const errCls = 'border-danger focus:ring-danger/15'

export function Field({ label, error, hint, children, className }: { label: string; error?: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={twMerge('block', className)}>
      <span className="mb-1.5 block text-[13px] font-medium text-ink-2">{label}</span>
      {children}
      {error ? <span className="mt-1 block text-xs text-danger">{error}</span> : hint ? <span className="mt-1 block text-xs text-muted">{hint}</span> : null}
    </label>
  )
}

export function TextInput({ invalid, className, ...rest }: React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return <input className={twMerge(inputCls, 'h-10', invalid ? errCls : okCls, className)} {...rest} />
}

export function TextArea({ invalid, className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }) {
  return <textarea className={twMerge(inputCls, 'min-h-24 py-2.5 leading-relaxed', invalid ? errCls : okCls, className)} {...rest} />
}

export function Select({ invalid, className, children, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement> & { invalid?: boolean }) {
  return (
    <select className={twMerge(inputCls, 'h-10 cursor-pointer pr-8', invalid ? errCls : okCls, className)} {...rest}>
      {children}
    </select>
  )
}

/* ---------- PageHeader ---------- */
export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

/* ---------- EmptyState ---------- */
export function EmptyState({ icon, title, body, action }: { icon: React.ReactNode; title: string; body: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-line-2 text-muted">{icon}</span>
      <p className="mt-4 text-sm font-semibold text-ink">{title}</p>
      <p className="mt-1 max-w-xs text-sm text-muted">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

/* ---------- Detail list (for View modals) ---------- */
export function DetailList({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
      {items.map((i) => (
        <div key={i.label} className="min-w-0">
          <dt className="text-xs text-muted">{i.label}</dt>
          <dd className="mt-0.5 break-words text-sm font-medium text-ink">{i.value}</dd>
        </div>
      ))}
    </dl>
  )
}
