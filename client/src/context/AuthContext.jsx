import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { api, setAuthToken } from '../api/client.js'

export const TOKEN_KEY = 'library.token'

const AuthContext = createContext(null)

// Read the JWT's payload ({ sub, role, exp }). Only used to know who is logged in and
// to skip expired tokens - the API still verifies the signature on every request.
function decodeToken(token) {
  try {
    return JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
  } catch {
    return null
  }
}

// Runs once, before the first render: restore a saved token if it's still valid
function loadToken() {
  const token = localStorage.getItem(TOKEN_KEY)
  const payload = token && decodeToken(token)
  if (!payload?.exp || payload.exp * 1000 <= Date.now()) {
    localStorage.removeItem(TOKEN_KEY)
    return null
  }
  setAuthToken(token) // so the very first requests are already authenticated
  return token
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(loadToken)
  const [user, setUser] = useState(null)

  // Who the token belongs to, known immediately (before /users/profile answers)
  const payload = token ? decodeToken(token) : null
  const userId = payload?.sub ?? null
  const role = payload?.role ?? null // 'PATRON' or 'LIBRARIAN'

  // Called by LoginPage and RegisterPage with the API's { accessToken, user } response
  const saveSession = useCallback((accessToken, newUser) => {
    localStorage.setItem(TOKEN_KEY, accessToken) // keep the JWT across page reloads
    setAuthToken(accessToken)
    setToken(accessToken)
    setUser(newUser)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    setAuthToken(null)
    setToken(null)
    setUser(null)
  }, [])

  // After a page reload we only have the token: fetch the user's details
  useEffect(() => {
    if (!token || user) return
    const controller = new AbortController()
    api
      .get('/users/profile', { signal: controller.signal })
      .then((res) => setUser(res.data))
      .catch((err) => {
        if (!controller.signal.aborted && err.response?.status === 401) logout()
      })
    return () => controller.abort()
  }, [token, user, logout])

  // Any 401 on an authenticated request means the token is no longer valid: log out
  useEffect(() => {
    const id = api.interceptors.response.use(
      (res) => res,
      (err) => {
        const url = err.config?.url ?? ''
        if (err.response?.status === 401 && token && !url.startsWith('/auth/')) logout()
        return Promise.reject(err)
      },
    )
    return () => api.interceptors.response.eject(id)
  }, [token, logout])

  const value = { token, user, userId, role, isAuthenticated: !!token, saveSession, logout }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
