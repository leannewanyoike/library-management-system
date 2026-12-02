import axios from 'axios'

// VITE_API_URL comes from client/.env (Vite only exposes variables that start with VITE_)
const baseURL = import.meta.env.VITE_API_URL

if (!baseURL) {
  console.warn('VITE_API_URL is not set. Create client/.env with VITE_API_URL=http://localhost:3000')
}

// One shared axios instance, so every request goes to the NestJS API
export const api = axios.create({ baseURL: baseURL ?? 'http://localhost:3000' })

// Turn any axios error into a short message for the UI
export function errorMessage(err) {
  if (err.response) {
    const msg = err.response.data?.message
    return Array.isArray(msg) ? msg.join(', ') : (msg ?? `Request failed (${err.response.status})`)
  }
  if (err.request) return 'Could not reach the API. Is the NestJS server running on port 3000?'
  return err.message
}

// axios throws a CanceledError when we abort a request on purpose (see the AbortController in BookGrid)
export const isCanceled = (err) => axios.isCancel(err)

// ---- Auth token ------------------------------------------------------------
// AuthContext calls this on login/logout. Every later request then carries
// "Authorization: Bearer <token>", which the API's JwtAuthGuard verifies.
export function setAuthToken(token) {
  if (token) api.defaults.headers.common.Authorization = `Bearer ${token}`
  else delete api.defaults.headers.common.Authorization
}
