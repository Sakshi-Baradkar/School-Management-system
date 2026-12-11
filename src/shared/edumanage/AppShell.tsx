import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertCircle, BookOpenCheck, ChevronDown, ExternalLink, GraduationCap, LayoutDashboard, Loader2, LogOut, Menu, Search, UserRound, Users, X,
} from 'lucide-react'
import { useGlobalSearch, type GlobalSearchResult, type GlobalSearchResults } from '../../context/GlobalSearchContext'
import { Avatar } from './ui'
import type { AdminPage } from './types'
import { SCHOOL_NAME } from './data'

const NAV: { id: AdminPage; label: string; icon: React.ElementType }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'students', label: 'Students', icon: Users },
  { id: 'teachers', label: 'Teachers', icon: UserRound },
  { id: 'homework', label: 'Homework', icon: BookOpenCheck },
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

const EMPTY_SEARCH: GlobalSearchResults = { students: [], teachers: [], homework: [] }

function TopBar({ user, onMenu, onLogout }: { user?: AppShellUser | null; onMenu: () => void; onLogout?: () => void }) {
  const displayName = user?.name || 'Anita Raghavan'
  const displayEmail = user?.email || 'admin@greenfield.edu'
  const displayRole = formatRoleLabel(user?.role)
  const globalSearch = useGlobalSearch()

  const [profileOpen, setProfileOpen] = useState(false)
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [results, setResults] = useState<GlobalSearchResults>(EMPTY_SEARCH)

  const ref = useRef<HTMLDivElement>(null)
  const desktopInputRef = useRef<HTMLInputElement>(null)
  const mobileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setProfileOpen(false)
        setSearchOpen(false)
      }
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (window.innerWidth < 640) {
          setMobileSearchOpen(true)
          window.setTimeout(() => mobileInputRef.current?.focus(), 0)
        } else {
          desktopInputRef.current?.focus()
        }
        setSearchOpen(true)
      } else if (e.key === 'Escape') {
        setSearchOpen(false)
        setProfileOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  useEffect(() => {
    if (!globalSearch) return
    const q = searchQuery.trim()
    if (!q) {
      setResults(EMPTY_SEARCH)
      setSearchError(null)
      setSearching(false)
      return
    }

    let cancelled = false
    setSearching(true)
    setSearchError(null)

    const timer = window.setTimeout(async () => {
      try {
        const next = await globalSearch.search(q)
        if (!cancelled) setResults(next)
      } catch (err) {
        if (!cancelled) {
          setResults(EMPTY_SEARCH)
          setSearchError(err instanceof Error ? err.message : 'Search failed.')
        }
      } finally {
        if (!cancelled) setSearching(false)
      }
    }, 250)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [searchQuery, globalSearch])

  function handleSelect(item: GlobalSearchResult) {
    setSearchOpen(false)
    setMobileSearchOpen(false)
    setSearchQuery('')
    globalSearch?.selectResult(item)
  }

  const showDropdown = Boolean(globalSearch && searchOpen && searchQuery.trim().length > 0)
  const totalResults = results.students.length + results.teachers.length + results.homework.length
  const searchPlaceholder =
    globalSearch?.role === 'teacher'
      ? 'Search homework…'
      : 'Search students, teachers, homework…'

  return (
    <header ref={ref} className="relative shrink-0 border-b border-line bg-surface">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
        <button type="button" aria-label="Open menu" onClick={onMenu} className="grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-canvas lg:hidden">
          <Menu className="size-5" />
        </button>

        <div className="relative hidden max-w-md flex-1 sm:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
          <input
            ref={desktopInputRef}
            value={searchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              setSearchOpen(true)
            }}
            placeholder={searchPlaceholder}
            aria-label="Global search"
            className="h-9 w-full rounded-lg border border-transparent bg-canvas pl-9 pr-14 text-sm outline-none transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-subtle focus:border-brand-500 focus:bg-surface focus:ring-4 focus:ring-brand-500/15"
          />
          {searchQuery ? (
            <button
              type="button"
              aria-label="Clear global search"
              onClick={() => {
                setSearchQuery('')
                setResults(EMPTY_SEARCH)
                desktopInputRef.current?.focus()
              }}
              className="absolute right-2.5 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded text-subtle hover:text-ink"
            >
              <X className="size-3.5" />
            </button>
          ) : (
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-line bg-surface px-1.5 text-[11px] text-muted">⌘K</kbd>
          )}

          {showDropdown && (
            <SearchDropdown
              searching={searching}
              error={searchError}
              results={results}
              totalResults={totalResults}
              onSelect={handleSelect}
            />
          )}
        </div>

        <div className="ml-auto flex items-center gap-1">
          <button
            type="button"
            aria-label={mobileSearchOpen ? 'Close search' : 'Search'}
            onClick={() => {
              const next = !mobileSearchOpen
              setMobileSearchOpen(next)
              if (next) {
                setSearchOpen(true)
                window.setTimeout(() => mobileInputRef.current?.focus(), 0)
              } else {
                setSearchOpen(false)
              }
            }}
            className="grid size-9 place-items-center rounded-lg text-ink-2 hover:bg-canvas sm:hidden"
          >
            {mobileSearchOpen ? <X className="size-4.5" /> : <Search className="size-4.5" />}
          </button>

          <div className="relative ml-1">
            <button
              type="button"
              onClick={() => setProfileOpen((open) => !open)}
              className="flex items-center gap-2.5 rounded-lg py-1 pl-1 pr-2 transition-colors duration-150 hover:bg-canvas"
            >
              <Avatar name={displayName} size="sm" />
              <span className="hidden text-left leading-tight md:block">
                <span className="block text-[13px] font-medium text-ink">{displayName}</span>
                <span className="block text-[11px] text-muted">{displayRole}</span>
              </span>
              <ChevronDown className="hidden size-3.5 text-muted md:block" />
            </button>
            <Dropdown open={profileOpen} className="w-56">
              <div className="border-b border-line px-4 py-3">
                <p className="text-sm font-medium">{displayName}</p>
                <p className="truncate text-xs text-muted">{displayEmail}</p>
                <p className="mt-0.5 text-[11px] text-subtle">{displayRole}</p>
              </div>
              <div className="p-1">
                <button type="button" onClick={onLogout} className="flex h-9 w-full items-center gap-2.5 rounded-md px-3 text-sm text-danger hover:bg-danger-bg">
                  <LogOut className="size-4" /> Sign out
                </button>
              </div>
            </Dropdown>
          </div>
        </div>
      </div>

      {mobileSearchOpen && (
        <div className="relative border-t border-line bg-surface px-4 py-2.5 sm:hidden">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-subtle" />
            <input
              ref={mobileInputRef}
              value={searchQuery}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setSearchOpen(true)
              }}
              placeholder={searchPlaceholder}
              aria-label="Global search"
              className="h-9 w-full rounded-lg border border-line bg-canvas pl-9 pr-8 text-sm outline-none focus:border-brand-500 focus:bg-surface focus:ring-4 focus:ring-brand-500/15"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear global search"
                onClick={() => {
                  setSearchQuery('')
                  setResults(EMPTY_SEARCH)
                }}
                className="absolute right-2 top-1/2 grid size-5 -translate-y-1/2 place-items-center rounded text-subtle hover:text-ink"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
          {showDropdown && (
            <SearchDropdown
              searching={searching}
              error={searchError}
              results={results}
              totalResults={totalResults}
              onSelect={handleSelect}
            />
          )}
        </div>
      )}
    </header>
  )
}

function SearchDropdown({
  searching,
  error,
  results,
  totalResults,
  onSelect,
}: {
  searching: boolean
  error: string | null
  results: GlobalSearchResults
  totalResults: number
  onSelect: (item: GlobalSearchResult) => void
}) {
  const allGroups: { key: keyof GlobalSearchResults; label: string; icon: React.ElementType; items: GlobalSearchResult[] }[] = [
    { key: 'students', label: 'Students', icon: Users, items: results.students },
    { key: 'teachers', label: 'Teachers', icon: UserRound, items: results.teachers },
    { key: 'homework', label: 'Homework', icon: BookOpenCheck, items: results.homework },
  ]
  const groups = allGroups.filter((g) => g.items.length > 0)

  return (
    <div
      role="listbox"
      aria-label="Global search results"
      className="absolute left-0 right-0 top-full z-40 mt-2 max-h-96 overflow-y-auto rounded-xl border border-line bg-surface shadow-[0_16px_40px_-12px_rgba(15,23,42,0.2)]"
    >
      {searching ? (
        <div className="flex items-center gap-2 px-4 py-4 text-sm text-muted">
          <Loader2 className="size-4 animate-spin text-brand-600" />
          Searching…
        </div>
      ) : error ? (
        <div className="flex items-center gap-2 px-4 py-4 text-sm text-danger">
          <AlertCircle className="size-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : totalResults === 0 ? (
        <p className="px-4 py-4 text-sm text-muted">No matching results found.</p>
      ) : (
        <div className="divide-y divide-line-2 py-1">
          {groups.map((group) => {
            const Icon = group.icon
            return (
              <div key={group.key} className="py-1.5">
                <p className="px-3.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-muted">
                  {group.label}
                </p>
                <ul>
                  {group.items.map((item) => (
                    <li key={`${item.category}-${item.id}`}>
                      <button
                        type="button"
                        onClick={() => onSelect(item)}
                        className="flex w-full items-center gap-2.5 px-3.5 py-2 text-left transition-colors duration-150 hover:bg-canvas"
                      >
                        <Icon className="size-4 shrink-0 text-brand-600" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-ink">{item.title}</span>
                          <span className="block truncate text-xs text-muted">{item.subtitle}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
      )}
    </div>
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
