'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { authAPI, setAuthToken } from '@/lib/api'

// ===== Types =====
interface AuthUser {
  id: string
  email: string
  name?: string | null
}

interface AuthContextValue {
  user: AuthUser | null
  token: string | null
  loading: boolean
  isAuthenticated: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (name: string, email: string, password: string) => Promise<void>
  signOut: () => void
}

interface StoredAuth {
  user: AuthUser | null
  token: string | null
}

const STORAGE_KEY = 'iwishlist.auth'

// ===== Storage Helpers =====
const readStoredAuth = (): StoredAuth | null => {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

const writeStoredAuth = (payload: StoredAuth | null) => {
  if (typeof window === 'undefined') return
  if (payload?.token && payload.user) {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } else {
    window.localStorage.removeItem(STORAGE_KEY)
  }
}

// ===== Context =====
const AuthContext = createContext<AuthContextValue | undefined>(undefined)

// ===== Provider =====
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StoredAuth & { loading: boolean }>({
    user: null,
    token: null,
    loading: true,
  })

  useEffect(() => {
    const cached = readStoredAuth()

    if (cached?.token) {
      setAuthToken(cached.token)
    }

    setState({
      user: cached?.user ?? null,
      token: cached?.token ?? null,
      loading: false,
    })
  }, [])

  const persist = useCallback((payload: StoredAuth) => {
    setAuthToken(payload.token)
    writeStoredAuth(payload.token ? payload : null)
    setState({
      ...payload,
      loading: false,
    })
  }, [])

  const handleAuth = useCallback(
    async (fn: Promise<{ user: AuthUser; token: string }>) => {
      const result = await fn
      persist({ user: result.user, token: result.token })
    },
    [persist]
  )

  const signIn = useCallback(
    async (email: string, password: string) => {
      await handleAuth(authAPI.signIn(email, password))
    },
    [handleAuth]
  )

  const signUp = useCallback(
    async (name: string, email: string, password: string) => {
      await handleAuth(authAPI.signUp(name, email, password))
    },
    [handleAuth]
  )

  const signOut = useCallback(() => {
    persist({ user: null, token: null })
  }, [persist])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: state.user,
      token: state.token,
      loading: state.loading,
      isAuthenticated: Boolean(state.user && state.token),
      signIn,
      signUp,
      signOut,
    }),
    [state, signIn, signUp, signOut]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// ===== Hook =====
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return context
}
