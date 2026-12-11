import React, { useState } from 'react'
import { Eye, EyeOff, GraduationCap, Loader2, AlertCircle, ShieldCheck } from 'lucide-react'

type Props = Partial<typeof args> & {
  onSubmit?: (values: { email: string; password: string; remember: boolean }) => void
  onParentPortal?: () => void
}

export default function AdminLogin(props: Props) {
  const { state, email: initialEmail, onSubmit, onParentPortal } = { ...args, ...props }
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [remember, setRemember] = useState(true)
  const [touched, setTouched] = useState({ email: false, password: false })
  const [submitted, setSubmitted] = useState(false)

  const emailError = !email.trim()
    ? 'Enter your work email.'
    : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ? 'That doesn’t look like a valid email address.'
      : ''
  const passwordError = !password
    ? 'Enter your password.'
    : password.length < 8
      ? 'Password must be at least 8 characters.'
      : ''
  const showEmailError = (touched.email || submitted) && emailError
  const showPasswordError = (touched.password || submitted) && passwordError
  const submitting = state === 'submitting'

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitted(true)
    if (emailError || passwordError) return
    onSubmit?.({ email, password, remember })
  }

  return (
    <main className="flex min-h-screen w-full bg-surface font-sans">
      {/* Brand panel */}
      <section className="relative hidden w-[44%] max-w-[560px] flex-col justify-between bg-brand-900 p-12 text-white lg:flex">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-lg bg-white/10">
            <GraduationCap className="size-5" />
          </span>
          <span className="text-lg font-semibold tracking-tight">EduManage</span>
        </div>

        <div className="max-w-sm">
          <h2 className="text-3xl font-semibold leading-tight tracking-tight">
            Every student, teacher and assignment in one place.
          </h2>
          <p className="mt-4 text-[15px] leading-relaxed text-brand-100/80">
            Admissions, staff records and homework publishing for Greenfield Public School — with a
            separate portal parents can open on any phone.
          </p>
        </div>

        <figure className="border-t border-white/15 pt-6">
          <blockquote className="text-[15px] leading-relaxed text-brand-100">
            “Publishing homework used to mean three WhatsApp groups. Now parents just open the portal.”
          </blockquote>
          <figcaption className="mt-3 text-sm text-brand-100/70">
            Anita Raghavan · Principal, Greenfield Public School
          </figcaption>
        </figure>
      </section>

      {/* Form */}
      <section className="flex flex-1 items-center justify-center px-5 py-12 sm:px-10">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <span className="grid size-9 place-items-center rounded-lg bg-brand-600 text-white">
              <GraduationCap className="size-5" />
            </span>
            <span className="text-lg font-semibold tracking-tight">EduManage</span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-ink">Sign in to admin</h1>
          <p className="mt-1.5 text-sm text-muted">Use the account your school administrator created for you.</p>

          {state === 'error' && (
            <div role="alert" className="mt-6 flex gap-2.5 rounded-lg border border-danger/20 bg-danger-bg px-3.5 py-3 text-sm text-danger">
              <AlertCircle className="mt-0.5 size-4 shrink-0" />
              <span>The email or password is incorrect. Check them and try again.</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
            <div>
              <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-ink-2">Email</label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                placeholder="you@school.edu"
                aria-invalid={!!showEmailError}
                className={`h-11 w-full rounded-lg border bg-surface px-3.5 text-[15px] text-ink outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-subtle focus:ring-4 ${
                  showEmailError ? 'border-danger focus:ring-danger/15' : 'border-line focus:border-brand-500 focus:ring-brand-500/15'
                }`}
              />
              {showEmailError && <p className="mt-1.5 text-[13px] text-danger">{showEmailError}</p>}
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="password" className="block text-sm font-medium text-ink-2">Password</label>
                <button type="button" className="text-[13px] font-medium text-brand-600 hover:text-brand-700">
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="password"
                  type={show ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                  placeholder="Enter your password"
                  aria-invalid={!!showPasswordError}
                  className={`h-11 w-full rounded-lg border bg-surface pl-3.5 pr-11 text-[15px] text-ink outline-none transition-[border-color,box-shadow] duration-150 placeholder:text-subtle focus:ring-4 ${
                    showPasswordError ? 'border-danger focus:ring-danger/15' : 'border-line focus:border-brand-500 focus:ring-brand-500/15'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  aria-label={show ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 grid w-11 place-items-center text-muted hover:text-ink"
                >
                  {show ? <EyeOff className="size-4.5" /> : <Eye className="size-4.5" />}
                </button>
              </div>
              {showPasswordError && <p className="mt-1.5 text-[13px] text-danger">{showPasswordError}</p>}
            </div>

            <label className="flex cursor-pointer select-none items-center gap-2.5 text-sm text-ink-2">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="size-4 rounded border-line accent-brand-600"
              />
              Keep me signed in on this device
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-brand-600 text-[15px] font-medium text-white transition-colors duration-150 hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {submitting && <Loader2 className="size-4 animate-spin" />}
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          <div className="mt-8 flex items-center gap-2 border-t border-line pt-6 text-[13px] text-muted">
            <ShieldCheck className="size-4 shrink-0 text-subtle" />
            <span>
              Are you a parent?{' '}
              <button type="button" onClick={onParentPortal} className="font-medium text-brand-600 hover:text-brand-700">
                Open the Parent Portal
              </button>
            </span>
          </div>
        </div>
      </section>
    </main>
  )
}

export const args = {
  state: 'default',
  email: 'admin@greenfield.edu',
}

export const argTypes = {
  state: { control: 'select', options: ['default', 'submitting', 'error'] },
  email: { control: 'text' },
}
