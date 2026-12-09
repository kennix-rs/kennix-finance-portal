import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { financeApi, financeRole } from '../services/api'
import type { FinanceRole, SessionUser } from '../types'

interface AuthValue {
  session: SessionUser | null
  role: FinanceRole | null
  /** True until the saved session has been checked with the API. */
  checking: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionUser | null>(null)
  const [checking, setChecking] = useState(() => financeApi.hasSession())

  useEffect(() => {
    if (!financeApi.hasSession()) return
    financeApi.me().then(setSession).catch(() => setSession(null)).finally(() => setChecking(false))
  }, [])

  const login = useCallback(async (email: string, password: string) => { setSession(await financeApi.login(email, password)) }, [])
  const logout = useCallback(async () => { await financeApi.logout(); setSession(null) }, [])
  return <AuthContext.Provider value={{ session, role: session ? financeRole(session) : null, checking, login, logout }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used within AuthProvider')
  return value
}
