import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react'
import { authService } from '../services'
import { TOKEN_KEY, USER_KEY, setUnauthorizedHandler } from '../services/api'

const AuthContext = createContext(null)

function readStoredUser() {
  try {
    return localStorage.getItem(TOKEN_KEY) ? JSON.parse(localStorage.getItem(USER_KEY)) : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readStoredUser)
  const [loading, setLoading] = useState(() => !!localStorage.getItem(TOKEN_KEY))

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setUser(null)
  }, [])

  const storeSession = useCallback(({ token, user: u }) => {
    localStorage.setItem(TOKEN_KEY, token)
    localStorage.setItem(USER_KEY, JSON.stringify(u))
    setUser(u)
    return u
  }, [])

  // Any 401 from the API means the token is gone or expired.
  useEffect(() => { setUnauthorizedHandler(clearSession) }, [clearSession])

  // Re-validate a stored token on startup so a stale or tampered session is not trusted.
  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return
    authService.me()
      .then((u) => { localStorage.setItem(USER_KEY, JSON.stringify(u)); setUser(u) })
      .catch((err) => { if (err.status === 401 || err.status === 404) clearSession() })
      .finally(() => setLoading(false))
  }, [clearSession])

  const login = useCallback(async (email, password) => storeSession(await authService.login(email, password)), [storeSession])
  const register = useCallback(async (data) => storeSession(await authService.register(data)), [storeSession])

  const updateProfile = useCallback(async (data) => {
    const u = await authService.updateProfile(data)
    localStorage.setItem(USER_KEY, JSON.stringify(u))
    setUser(u)
    return u
  }, [])

  const value = useMemo(() => ({
    user,
    loading,
    login,
    register,
    logout: clearSession,
    updateProfile,
    isAuthenticated: !!user,
    isAdmin: user?.role === 'ADMIN',
  }), [user, loading, login, register, clearSession, updateProfile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
