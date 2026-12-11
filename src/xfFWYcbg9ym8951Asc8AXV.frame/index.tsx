import React from 'react'
import { ArrowRight, ArrowUpRight, CalendarClock, Paperclip, Plus } from 'lucide-react'
import { format, parseISO } from 'date-fns'

import { AppShell } from '../shared/edumanage/AppShell'
import { Avatar, Button, PageHeader } from '../shared/edumanage/ui'
import { StatusBadge } from '../shared/edumanage/StatusBadge'
import { ENROLMENT_BY_CLASS, HOMEWORK, HOMEWORK_BY_WEEK, STUDENTS, TEACHERS } from '../shared/edumanage/data'
import type { AdminPage } from '../shared/edumanage/types'

type Props = Partial<typeof args> & {
  onNavigate?: (page: AdminPage) => void
  onLogout?: () => void
  onParentPortal?: () => void
}

export default function Dashboard(props: Props) {
  const { adminName, state, onNavigate, onLogout, onParentPortal } = { ...args, ...props }
  const loading = state === 'loading'
  const recentStudents = [...STUDENTS].sort((a, b) => b.admittedOn.localeCompare(a.admittedOn)).slice(0, 5)
  const recentHomework = [...HOMEWORK].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5)

  return (
    <AppShell active="dashboard" onNavigate={onNavigate} onLogout={onLogout} onParentPortal={onParentPortal}>
      <PageHeader
        title={`Good morning, ${adminName.split(' ')[0]}`}
        description="Tuesday, 11 March 2025 · Term 3, week 9"
        actions={
          <>
            <Button variant="secondary" onClick={() => onNavigate?.('students')}>
              <Plus className="size-4" /> Add student
            </Button>
            <Button onClick={() => onNavigate?.('homework')}>
              <Plus className="size-4" /> New homework
            </Button>
          </>
        }
      />

      {/* Summary */}
      <section className="mt-6 grid grid-cols-1 divide-y divide-line rounded-xl border border-line bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <Stat loading={loading} label="Total students" value="1,248" delta="+42 admitted this term" onClick={() => onNavigate?.('students')} />
        <Stat loading={loading} label="Total teachers" value={`${TEACHERS.length * 8}`} delta="2 vacancies open" onClick={() => onNavigate?.('teachers')} />
        <Stat loading={loading} label="Homework this week" value="31" delta="+7 vs last week" onClick={() => onNavigate?.('homework')} />
      </section>

      {/* Charts */}
      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-line bg-surface p-5 lg:col-span-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-ink">Homework published per week</h2>
            <span className="text-xs text-muted">Last 6 weeks · all classes</span>
          </div>
          <WeeklyBars loading={loading} />
        </div>

        <div className="rounded-xl border border-line bg-surface p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-ink">Enrolment by class</h2>
            <span className="text-xs text-muted">1,248 total</span>
          </div>
          <ul className="mt-5 space-y-3.5">
            {ENROLMENT_BY_CLASS.map((c) => (
              <li key={c.label} className="grid grid-cols-[64px_1fr_36px] items-center gap-3 text-[13px]">
                <span className="text-ink-2">{c.label}</span>
                <span className="h-2 overflow-hidden rounded-full bg-line-2">
                  <span className="block h-full rounded-full bg-brand-500" style={{ width: loading ? '0%' : `${(c.value / 260) * 100}%` }} />
                </span>
                <span className="text-right font-medium tabular-nums text-ink">{c.value}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Recent */}
      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="overflow-hidden rounded-xl border border-line bg-surface lg:col-span-3">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="text-[15px] font-semibold text-ink">Recent admissions</h2>
            <button type="button" onClick={() => onNavigate?.('students')} className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-600 hover:text-brand-700">
              All students <ArrowRight className="size-3.5" />
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-y border-line bg-canvas text-left text-xs text-muted">
                  <th className="px-5 py-2.5 font-medium">Student</th>
                  <th className="px-3 py-2.5 font-medium">Admission no.</th>
                  <th className="px-3 py-2.5 font-medium">Class</th>
                  <th className="px-5 py-2.5 text-right font-medium">Admitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-2">
                {recentStudents.map((s) => (
                  <tr key={s.id}>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={`${s.firstName} ${s.lastName}`} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-ink">{s.firstName} {s.lastName}</p>
                          <p className="truncate text-xs text-muted">{s.parentName}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-3 font-mono text-[12.5px] text-ink-2">{s.admissionNo}</td>
                    <td className="whitespace-nowrap px-3 py-3 text-ink-2">{s.className} · {s.section}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-right text-muted">{format(parseISO(s.admittedOn), 'd MMM yyyy')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-line bg-surface lg:col-span-2">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="text-[15px] font-semibold text-ink">Recent homework</h2>
            <button type="button" onClick={() => onNavigate?.('homework')} className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-600 hover:text-brand-700">
              Manage <ArrowRight className="size-3.5" />
            </button>
          </div>
          <ul className="divide-y divide-line-2 border-t border-line">
            {recentHomework.map((h) => (
              <li key={h.id} className="px-5 py-3.5">
                <div className="flex items-start justify-between gap-3">
                  <p className="min-w-0 text-sm font-medium leading-snug text-ink">{h.title}</p>
                  <StatusBadge status={h.status} />
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                  <span>{h.subject} · {h.className}</span>
                  <span className="inline-flex items-center gap-1"><CalendarClock className="size-3.5" />Due {format(parseISO(h.dueDate), 'd MMM')}</span>
                  {h.attachments.length > 0 && <span className="inline-flex items-center gap-1"><Paperclip className="size-3.5" />{h.attachments.length}</span>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </AppShell>
  )
}

export const args = {
  adminName: 'Anita Raghavan',
  state: 'default',
}

export const argTypes = {
  adminName: { control: 'text' },
  state: { control: 'radio', options: ['default', 'loading'] },
}

function Stat({ label, value, delta, loading, onClick }: { label: string; value: string; delta: string; loading: boolean; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} className="group flex flex-col items-start px-5 py-5 text-left transition-colors duration-150 hover:bg-canvas/60">
      <span className="flex w-full items-center justify-between text-[13px] text-muted">
        {label}
        <ArrowUpRight className="size-4 text-subtle opacity-0 transition-opacity duration-150 group-hover:opacity-100" />
      </span>
      {loading ? (
        <span className="mt-2 h-9 w-24 animate-pulse rounded-md bg-line-2" />
      ) : (
        <span className="mt-1.5 text-[32px] font-semibold leading-none tracking-tight tabular-nums text-ink">{value}</span>
      )}
      <span className="mt-2.5 text-xs text-muted">{delta}</span>
    </button>
  )
}

function WeeklyBars({ loading }: { loading: boolean }) {
  const max = 35
  const last = HOMEWORK_BY_WEEK.length - 1
  return (
    <div className="mt-6">
      <div className="relative grid h-52 grid-cols-6 items-end gap-3 sm:gap-6">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line" style={{ bottom: `${(i / 3) * 100}%` }} />
        ))}
        {HOMEWORK_BY_WEEK.map((w, i) => (
          <div key={w.label} className="relative flex h-full flex-col items-center justify-end">
            <span className={`mb-1.5 text-xs font-medium tabular-nums ${i === last ? 'text-brand-700' : 'text-muted'}`}>{loading ? '' : w.value}</span>
            <span
              className={`w-full max-w-12 rounded-t-md ${i === last ? 'bg-brand-600' : 'bg-brand-200'}`}
              style={{ height: loading ? '4%' : `${(w.value / max) * 100}%` }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-6 gap-3 border-t border-line pt-2 text-center text-xs text-muted sm:gap-6">
        {HOMEWORK_BY_WEEK.map((w) => <span key={w.label}>{w.label}</span>)}
      </div>
    </div>
  )
}
