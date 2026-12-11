import React from 'react'
import { AlertCircle, ArrowRight, ArrowUpRight, CalendarClock, Paperclip, Plus, RotateCw } from 'lucide-react'
import { format, parseISO } from 'date-fns'

import { AppShell, type AppShellUser } from '../shared/edumanage/AppShell'
import { Avatar, Button, PageHeader } from '../shared/edumanage/ui'
import { StatusBadge } from '../shared/edumanage/StatusBadge'
import { ENROLMENT_BY_CLASS, HOMEWORK, HOMEWORK_BY_WEEK, STUDENTS, TEACHERS } from '../shared/edumanage/data'
import type { DashboardSummary } from '../shared/edumanage/api/services'
import type { AdminPage } from '../shared/edumanage/types'

type Props = Partial<typeof args> & {
  liveMode?: boolean
  summary?: DashboardSummary | null
  error?: string | null
  onRetry?: () => void
  user?: AppShellUser | null
  onNavigate?: (page: AdminPage) => void
  onLogout?: () => void
  onParentPortal?: () => void
}

export default function Dashboard(props: Props) {
  const {
    adminName,
    state,
    liveMode = false,
    summary,
    error,
    onRetry,
    user,
    onNavigate,
    onLogout,
    onParentPortal,
  } = { ...args, ...props }

  const loading = state === 'loading'
  const effectiveName = user?.name || adminName
  const isAdmin = !user || user.role === 'admin'

  const recentStudents = liveMode
    ? summary?.recentStudents ?? []
    : [...STUDENTS].sort((a, b) => b.admittedOn.localeCompare(a.admittedOn)).slice(0, 5)

  const recentHomework = liveMode
    ? (summary?.recentHomework ?? []).map((h) => ({
        id: h.id,
        title: h.title,
        subject: h.subject,
        className: h.className,
        dueDate: h.dueDate,
        status: h.isOverdue ? ('overdue' as const) : h.status,
        attachmentCount: h.attachments.length,
      }))
    : [...HOMEWORK]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 5)
        .map((h) => ({
          id: h.id,
          title: h.title,
          subject: h.subject,
          className: h.className,
          dueDate: h.dueDate,
          status: h.status,
          attachmentCount: h.attachments.length,
        }))

  const classDistribution = liveMode
    ? (summary?.studentDistributionByClass ?? []).map((c) => ({ label: c.className, value: c.count }))
    : ENROLMENT_BY_CLASS

  const weeklyBars = liveMode
    ? (summary?.homeworkDistributionByWeek ?? []).map((w) => ({ label: w.label, value: w.count }))
    : HOMEWORK_BY_WEEK

  const totalStudentsDisplay = liveMode
    ? summary
      ? summary.totalStudents.toLocaleString()
      : '—'
    : '1,248'

  const totalTeachersDisplay = liveMode
    ? summary
      ? summary.totalTeachers.toLocaleString()
      : '—'
    : `${TEACHERS.length * 8}`

  const totalHomeworkDisplay = liveMode
    ? summary
      ? summary.totalHomework.toLocaleString()
      : '—'
    : '31'

  const studentsDelta = liveMode
    ? summary
      ? summary.totalStudents === 0
        ? 'No students enrolled yet'
        : 'Enrolled across all classes'
      : 'Waiting for data'
    : '+42 admitted this term'

  const teachersDelta = liveMode
    ? summary
      ? summary.totalTeachers === 0
        ? 'No teachers added yet'
        : 'Active teaching staff'
      : 'Waiting for data'
    : '2 vacancies open'

  const homeworkDelta = liveMode
    ? summary
      ? `${summary.publishedHomeworkCount} published · ${summary.draftHomeworkCount} draft${summary.draftHomeworkCount === 1 ? '' : 's'}`
      : 'Waiting for data'
    : '+7 vs last week'

  const headerDescription = liveMode
    ? format(new Date(), 'EEEE, d MMMM yyyy')
    : 'Tuesday, 11 March 2025 · Term 3, week 9'

  return (
    <AppShell active="dashboard" user={user} onNavigate={onNavigate} onLogout={onLogout} onParentPortal={onParentPortal}>
      <PageHeader
        title={`Good morning, ${effectiveName.split(' ')[0]}`}
        description={headerDescription}
        actions={
          <>
            {isAdmin && (
              <Button variant="secondary" onClick={() => onNavigate?.('students')}>
                <Plus className="size-4" /> Add student
              </Button>
            )}
            <Button onClick={() => onNavigate?.('homework')}>
              <Plus className="size-4" /> New homework
            </Button>
          </>
        }
      />

      {liveMode && error && !loading && (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/25 bg-danger-bg px-4 py-3 text-sm text-danger"
        >
          <span className="flex items-center gap-2.5">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </span>
          {onRetry && (
            <Button size="sm" variant="secondary" onClick={onRetry}>
              <RotateCw className="size-3.5" /> Retry
            </Button>
          )}
        </div>
      )}

      {/* Summary */}
      <section className="mt-6 grid grid-cols-1 divide-y divide-line rounded-xl border border-line bg-surface sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <Stat
          loading={loading}
          label="Total students"
          value={totalStudentsDisplay}
          delta={studentsDelta}
          onClick={isAdmin ? () => onNavigate?.('students') : undefined}
        />
        <Stat
          loading={loading}
          label="Total teachers"
          value={totalTeachersDisplay}
          delta={teachersDelta}
          onClick={isAdmin ? () => onNavigate?.('teachers') : undefined}
        />
        <Stat
          loading={loading}
          label={liveMode ? 'Total homework' : 'Homework this week'}
          value={totalHomeworkDisplay}
          delta={homeworkDelta}
          onClick={() => onNavigate?.('homework')}
        />
      </section>

      {/* Charts */}
      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-line bg-surface p-5 lg:col-span-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-ink">Homework published per week</h2>
            <span className="text-xs text-muted">Last 6 weeks · all classes</span>
          </div>
          {liveMode && !loading && weeklyBars.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted">
              {error ? 'Unable to load weekly homework chart.' : 'No homework activity recorded yet.'}
            </p>
          ) : (
            <WeeklyBars loading={loading} bars={weeklyBars} />
          )}
        </div>

        <div className="rounded-xl border border-line bg-surface p-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-[15px] font-semibold text-ink">Enrolment by class</h2>
            <span className="text-xs text-muted">
              {liveMode ? (summary ? `${summary.totalStudents.toLocaleString()} total` : '—') : '1,248 total'}
            </span>
          </div>
          {liveMode && loading ? (
            <div className="mt-5 space-y-3.5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-4 animate-pulse rounded bg-line-2" />
              ))}
            </div>
          ) : liveMode && classDistribution.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted">
              {error ? 'Unable to load class distribution.' : 'No students enrolled yet.'}
            </p>
          ) : (
            <ul className="mt-5 space-y-3.5">
              {(() => {
                const maxClassCount = Math.max(1, ...classDistribution.map((item) => item.value))
                return classDistribution.map((c) => (
                  <li key={c.label} className="grid grid-cols-[64px_1fr_36px] items-center gap-3 text-[13px]">
                    <span className="text-ink-2">{c.label}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-line-2">
                      <span
                        className="block h-full rounded-full bg-brand-500"
                        style={{ width: loading ? '0%' : `${(c.value / maxClassCount) * 100}%` }}
                      />
                    </span>
                    <span className="text-right font-medium tabular-nums text-ink">{c.value}</span>
                  </li>
                ))
              })()}
            </ul>
          )}
        </div>
      </section>

      {/* Recent */}
      <section className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-5">
        <div className="overflow-hidden rounded-xl border border-line bg-surface lg:col-span-3">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="text-[15px] font-semibold text-ink">Recent admissions</h2>
            {isAdmin && (
              <button type="button" onClick={() => onNavigate?.('students')} className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-600 hover:text-brand-700">
                All students <ArrowRight className="size-3.5" />
              </button>
            )}
          </div>
          {liveMode && loading ? (
            <div className="space-y-3 border-t border-line p-5">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-10 animate-pulse rounded bg-line-2" />
              ))}
            </div>
          ) : recentStudents.length === 0 ? (
            <p className="border-t border-line px-5 py-12 text-center text-sm text-muted">
              {error ? 'Unable to load recent admissions.' : 'No students admitted yet.'}
            </p>
          ) : (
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
          )}
        </div>

        <div className="rounded-xl border border-line bg-surface lg:col-span-2">
          <div className="flex items-center justify-between px-5 py-4">
            <h2 className="text-[15px] font-semibold text-ink">Recent homework</h2>
            <button type="button" onClick={() => onNavigate?.('homework')} className="inline-flex items-center gap-1 text-[13px] font-medium text-brand-600 hover:text-brand-700">
              Manage <ArrowRight className="size-3.5" />
            </button>
          </div>
          {liveMode && loading ? (
            <div className="space-y-3 border-t border-line p-5">
              {Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-12 animate-pulse rounded bg-line-2" />
              ))}
            </div>
          ) : recentHomework.length === 0 ? (
            <p className="border-t border-line px-5 py-12 text-center text-sm text-muted">
              {error ? 'Unable to load recent homework.' : 'No homework created yet.'}
            </p>
          ) : (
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
                    {h.attachmentCount > 0 && <span className="inline-flex items-center gap-1"><Paperclip className="size-3.5" />{h.attachmentCount}</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}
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
  const interactive = typeof onClick === 'function'
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={!interactive}
      className={`group flex flex-col items-start px-5 py-5 text-left transition-colors duration-150 ${interactive ? 'hover:bg-canvas/60' : 'cursor-default'}`}
    >
      <span className="flex w-full items-center justify-between text-[13px] text-muted">
        {label}
        {interactive && <ArrowUpRight className="size-4 text-subtle opacity-0 transition-opacity duration-150 group-hover:opacity-100" />}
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

function WeeklyBars({ loading, bars }: { loading: boolean; bars: { label: string; value: number }[] }) {
  const displayBars = bars.length > 0 ? bars : HOMEWORK_BY_WEEK
  const max = Math.max(1, ...displayBars.map((w) => w.value))
  const last = displayBars.length - 1
  return (
    <div className="mt-6">
      <div
        className="relative grid h-52 items-end gap-3 sm:gap-6"
        style={{ gridTemplateColumns: `repeat(${displayBars.length}, minmax(0, 1fr))` }}
      >
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className="pointer-events-none absolute inset-x-0 border-t border-dashed border-line" style={{ bottom: `${(i / 3) * 100}%` }} />
        ))}
        {displayBars.map((w, i) => (
          <div key={w.label} className="relative flex h-full flex-col items-center justify-end">
            <span className={`mb-1.5 text-xs font-medium tabular-nums ${i === last ? 'text-brand-700' : 'text-muted'}`}>{loading ? '' : w.value}</span>
            <span
              className={`w-full max-w-12 rounded-t-md ${i === last ? 'bg-brand-600' : 'bg-brand-200'}`}
              style={{ height: loading ? '4%' : `${(w.value / max) * 100}%` }}
            />
          </div>
        ))}
      </div>
      <div
        className="mt-2 grid gap-3 border-t border-line pt-2 text-center text-xs text-muted sm:gap-6"
        style={{ gridTemplateColumns: `repeat(${displayBars.length}, minmax(0, 1fr))` }}
      >
        {displayBars.map((w) => <span key={w.label}>{w.label}</span>)}
      </div>
    </div>
  )
}
