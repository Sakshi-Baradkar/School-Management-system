import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getToken, setToken, UNAUTHORIZED_EVENT } from '../shared/edumanage/api/client'
import { authService, type AuthUser } from '../shared/edumanage/api/services'

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated'

type AuthContextValue = {
  user: AuthUser | null
  status: AuthStatus
  isAuthenticated: boolean
  login: (email: string, password: string, remember: boolean) => Promise<AuthUser>
  logout: () => void
  refreshSession: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [status, setStatus] = useState<AuthStatus>(() =>
    getToken() ? 'loading' : 'unauthenticated',
  )

  const refreshSession = useCallback(async () => {
    const token = getToken()
    if (!token) {
      setUser(null)
      setStatus('unauthenticated')
      return
    }

    setStatus('loading')
    try {
      const profile = await authService.me()
      setUser(profile)
      setStatus('authenticated')
    } catch {
      setToken(null)
      setUser(null)
      setStatus('unauthenticated')
    }
  }, [])

  useEffect(() => {
    void refreshSession()
  }, [refreshSession])

  useEffect(() => {
    const handleUnauthorized = () => {
      setToken(null)
      setUser(null)
      setStatus('unauthenticated')
    }
    window.addEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handleUnauthorized)
  }, [])

  const login = useCallback(async (email: string, password: string, remember: boolean) => {
    const profile = await authService.login(email, password, remember)
    setUser(profile)
    setStatus('authenticated')
    return profile
  }, [])

  const logout = useCallback(() => {
    authService.logout()
    setUser(null)
    setStatus('unauthenticated')
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      status,
      isAuthenticated: status === 'authenticated' && user !== null,
      login,
      logout,
      refreshSession,
    }),
    [user, status, login, logout, refreshSession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.')
  }
  return ctx
}
