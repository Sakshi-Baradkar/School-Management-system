import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bell, BookOpenCheck, ChevronDown, ExternalLink, GraduationCap, LayoutDashboard, LogOut, Menu, Search, Settings, UserRound, Users, X,
} from 'lucide-react'
import { Avatar } from './ui'
import type { AdminPage } from './types'
import { SCHOOL_NAME } from './data'

const NAV: { id: AdminPage; label: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'teachers', label: 'Teachers', icon: UserRound },
  { id: 'homework', label: 'Homework', icon: BookOpenCheck },
]

const NOTIFICATIONS = [
  { title: '3 homework assignments are past due', time: '10 min ago', unread: true },
  { title: 'Ishita Reddy was admitted to Class 5-A', time: '2 hours ago', unread: true },
  { title: 'Harpreet Singh saved a draft in Science', time: 'Yesterday', unread: false },
]

export type AppShellUser = {
  name: string
  email: string
  role: string
}

export function AppShell({
  active,
  user,
  onNavigate,
  onLogout,
  onParentPortal,
  children,
}: {
  active: AdminPage
  user?: AppShellUser | null
  onNavigate?: (page: AdminPage) => void
  onLogout?: () => void
  onParentPortal?: () => void
  children: React.ReactNode
}) {
  const [drawer, setDrawer] = useState(false)

  const sidebar = (
    <nav className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-2.5 px-5">
        <span className="grid size-8 place-items-center rounded-lg bg-brand-600 text-white">
          <GraduationCap className="size-4.5" />
        </span>
        <div className="min-w-0 leading-tight">
          <p className="text-[15px] font-semibold tracking-tight text-ink">EduManage</p>
          <p className="truncate text-[11px] text-muted">{SCHOOL_NAME}</p>
        </div>
      </div>

      <ul className="mt-2 space-y-0.5 px-3">
        {NAV.map((item) => {
          const on = item.id === active
          const Icon = item.icon
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  onNavigate?.(item.id)
                  setDrawer(false)
                }}
                aria-current={on ? 'page' : undefined}
                className={`flex h-9 w-full items-center gap-3 rounded-lg px-3 text-sm transition-colors duration-150 ${
                  on ? 'bg-brand-50 font-medium text-brand-700' : 'text-ink-2 hover:bg-canvas hover:text-ink'
                }`}
              >
                <Icon className={`size-4.5 ${on ? 'text-brand-600' : 'text-subtle'}`} />
                {item.label}
              </button>
            </li>
          )
        })}
      </ul>

      <div className="mt-auto space-y-0.5 border-t border-line px-3 py-3">
        <button type="button" onClick={onParentPortal} className="flex h-9 w-full items-center gap-3 rounded-lg px-3 text-sm text-ink-2 transition-colors duration-150 hover:bg-canvas hover:text-ink">
          <ExternalLink className="size-4.5 text-subtle" />
          Parent Portal
        </button>
        <button type="button" className="flex h-9 w-full items-center gap-3 rounded-lg px-3 text-sm text-ink-2 transition-colors duration-150 hover:bg-canvas hover:text-ink">
          <Settings className="size-4.5 text-subtle" />
          Settings
        </button>
      </div>
    </nav>
  )

  return (
    <div className="flex h-screen w-full overflow-hidden bg-canvas font-sans text-ink">
      <aside className="hidden w-60 shrink-0 border-r border-line bg-surface lg:block">{sidebar}</aside>

      <AnimatePresence>
        {drawer && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <motion.div className="absolute inset-0 bg-ink/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={() => setDrawer(false)} />
            <motion.aside
              className="absolute inset-y-0 left-0 w-64 bg-surface shadow-xl"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
            >
              <button type="button" aria-label="Close menu" onClick={() => setDrawer(false)} className="absolute right-3 top-4 grid size-8 place-items-center rounded-md text-muted hover:bg-canvas">
                <X className="size-4" />
              </button>
              {sidebar}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar user={user} onMenu={() => setDrawer(true)} onLogout={onLogout} />
        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1320px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
        </main>
      </div>
    </div>
  )
}

function formatRoleLabel(role?: string) {
  if (role === 'teacher') return 'Teacher'
  if (role === 'admin') return 'Administrator'
  return role || 'Administrator'
}

function TopBar({ user, onMenu, onLogout }: { user?: AppShellUser | null; onMenu: () => void; onLogout?: () => void }) {
  const displayName = user?.name || 'Anita Raghavan'
  const displayEmail = user?.email || 'admin@greenfield.edu'
  const displayRole = formatRoleLabel(user?.role)
  const [open, setOpen] = useState<'notif' | 'profile' | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const close = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(null)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])
  const unread = NOTIFICATIONS.filter((n) => n.unread).length

  return (
    <header ref={ref} className="flex h-16 shrink-0 items-center gap-3 border-b border-line bg-surface px-4 sm:px-6 lg:px-8">
      <button type="button" aria-label="Open menu" onClick={onMenu} className="grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-canvas lg:hidden">
        <Menu className="size-5" />
      </button>

      <div className="relative hidden max-w-md flex-1 sm:block">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
        <input
          placeholder="Search students, teachers, homework…"
          className="h-9 w-full rounded-lg border border-transparent bg-canvas pl-9 pr-14 text-sm outline-none transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-subtle focus:border-brand-500 focus:bg-surface focus:ring-4 focus:ring-brand-500/15"
        />
        <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-line bg-surface px-1.5 text-[11px] text-muted">⌘K</kbd>
      </div>

      <div className="ml-auto flex items-center gap-1">
        <button type="button" aria-label="Search" className="grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-canvas sm:hidden">
          <Search className="size-4.5" />
        </button>

        <div className="relative">
          <button
            type="button"
            aria-label={`Notifications, ${unread} unread`}
            onClick={() => setOpen(open === 'notif' ? null : 'notif')}
            className="relative grid size-9 place-items-center rounded-lg text-ink-2 transition-colors duration-150 hover:bg-canvas"
          >
            <Bell className="size-4.5" />
            {unread > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-danger ring-2 ring-surface" />}
          </button>
          <Dropdown open={open === 'notif'} className="w-80">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <p className="text-sm font-semibold">Notifications</p>
              <button type="button" className="text-xs font-medium text-brand-600 hover:text-brand-700">Mark all read</button>
            </div>
            <ul className="py-1">
              {NOTIFICATIONS.map((n) => (
                <li key={n.title} className="flex gap-3 px-4 py-2.5 hover:bg-canvas">
                  <span className={`mt-1.5 size-2 shrink-0 rounded-full ${n.unread ? 'bg-brand-600' : 'bg-transparent'}`} />
                  <div>
                    <p className="text-[13px] leading-snug text-ink">{n.title}</p>
                    <p className="mt-0.5 text-xs text-muted">{n.time}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Dropdown>
        </div>

        <div className="relative ml-1">
          <button
            type="button"
            onClick={() => setOpen(open === 'profile' ? null : 'profile')}
            className="flex items-center gap-2.5 rounded-lg py-1 pl-1 pr-2 transition-colors duration-150 hover:bg-canvas"
          >
            <Avatar name={displayName} size="sm" />
            <span className="hidden text-left leading-tight md:block">
              <span className="block text-[13px] font-medium text-ink">{displayName}</span>
              <span className="block text-[11px] text-muted">{displayRole}</span>
            </span>
            <ChevronDown className="hidden size-3.5 text-muted md:block" />
          </button>
          <Dropdown open={open === 'profile'} className="w-56">
            <div className="border-b border-line px-4 py-3">
              <p className="text-sm font-medium">{displayName}</p>
              <p className="truncate text-xs text-muted">{displayEmail}</p>
            </div>
            <div className="p-1">
              <button type="button" className="flex h-9 w-full items-center gap-2.5 rounded-md px-3 text-sm text-ink-2 hover:bg-canvas">
                <UserRound className="size-4 text-subtle" /> My profile
              </button>
              <button type="button" className="flex h-9 w-full items-center gap-2.5 rounded-md px-3 text-sm text-ink-2 hover:bg-canvas">
                <Settings className="size-4 text-subtle" /> School settings
              </button>
              <button type="button" onClick={onLogout} className="flex h-9 w-full items-center gap-2.5 rounded-md px-3 text-sm text-danger hover:bg-danger-bg">
                <LogOut className="size-4" /> Sign out
              </button>
            </div>
          </Dropdown>
        </div>
      </div>
    </header>
  )
}

function Dropdown({ open, className, children }: { open: boolean; className?: string; children: React.ReactNode }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0, y: -4, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -4, scale: 0.98 }}
          transition={{ duration: 0.16, ease: [0.23, 1, 0.32, 1] }}
          style={{ transformOrigin: 'top right' }}
          className={`absolute right-0 top-full z-30 mt-2 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-line bg-surface shadow-[0_16px_40px_-12px_rgba(15,23,42,0.2)] ${className}`}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
