import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, TOKEN_KEY, ROLE_KEY } from '../lib/api'

const AuthContext = createContext(null)
// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [role, setRole] = useState(() => localStorage.getItem(ROLE_KEY))
  const [account, setAccount] = useState(null)
  const [loading, setLoading] = useState(() => !!localStorage.getItem(TOKEN_KEY))

  const clear = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(ROLE_KEY)
    setToken(null)
    setRole(null)
    setAccount(null)
  }, [])

  const login = useCallback((nextRole, nextToken, doc) => {
    localStorage.setItem(TOKEN_KEY, nextToken)
    localStorage.setItem(ROLE_KEY, nextRole)
    setToken(nextToken)
    setRole(nextRole)
    setAccount(doc)
    setLoading(false)
  }, [])

  const refresh = useCallback(async () => {
    const r = localStorage.getItem(ROLE_KEY)
    if (!localStorage.getItem(TOKEN_KEY) || !r) return null
    const { data } = await api.get(r === 'captain' ? '/captains/profile' : '/users/profile')
    const doc = r === 'captain' ? data.captain : data.user
    setAccount(doc)
    return doc
  }, [])

  const logout = useCallback(async () => {
    const r = localStorage.getItem(ROLE_KEY)
    try {
      if (localStorage.getItem(TOKEN_KEY)) await api.post(r === 'captain' ? '/captains/logout' : '/users/logout')
    } catch {
      /* ignore - we clear locally anyway */
    }
    clear()
  }, [clear])

  // restore the session on first load
  useEffect(() => {
    let alive = true
    if (!token || !role) {
      setLoading(false)
      return undefined
    }
    refresh()
      .catch(() => alive && clear())
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const onUnauthorized = () => clear()
    window.addEventListener('gx:unauthorized', onUnauthorized)
    return () => window.removeEventListener('gx:unauthorized', onUnauthorized)
  }, [clear])

  const value = useMemo(
    () => ({ token, role, account, loading, login, logout, refresh, setAccount }),
    [token, role, account, loading, login, logout, refresh],
  )
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
