import axios from 'axios'

// The API origin always comes from the environment. In local development, when
// VITE_API_URL is not set, we assume the backend runs on port 5000 of the same host.
const fromEnv = (import.meta.env.VITE_API_URL || '').trim().replace(/\/$/, '')
const devFallback = import.meta.env.DEV ? `${window.location.protocol}//${window.location.hostname}:5000` : ''

export const API_URL = fromEnv || devFallback
export const API_CONFIGURED = Boolean(API_URL)
export const TOKEN_KEY = 'gx_token'
export const ROLE_KEY = 'gx_role'

export const api = axios.create({ baseURL: `${API_URL}/api`, timeout: 25000 })

api.interceptors.request.use((cfg) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) cfg.headers.Authorization = `Bearer ${token}`
  return cfg
})

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem(TOKEN_KEY) && !err.config?.url?.includes('/login')) {
      window.dispatchEvent(new Event('gx:unauthorized'))
    }
    return Promise.reject(err)
  },
)

export function errMsg(e, fallback = 'Something went wrong. Please try again.') {
  if (e?.response?.data?.message) return e.response.data.message
  if (!API_CONFIGURED) return 'The app is not connected to a server yet (VITE_API_URL is missing).'
  if (e?.code === 'ERR_NETWORK' || e?.message === 'Network Error') return 'Cannot reach the server. Check your connection.'
  if (e?.code === 'ECONNABORTED') return 'The request timed out. Please try again.'
  return fallback
}

export const isNetworkError = (e) => e?.code === 'ERR_NETWORK' || e?.message === 'Network Error'
