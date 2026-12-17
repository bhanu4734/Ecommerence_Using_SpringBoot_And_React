import axios from 'axios'

// Empty base URL = same origin; in development Vite proxies /api to the backend (see vite.config.js).
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? ''
export const TOKEN_KEY = 'brivora_token'
export const USER_KEY = 'brivora_user'

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

let onUnauthorized = null
/** AuthContext registers a callback so an expired/invalid token logs the user out everywhere. */
export const setUnauthorizedHandler = (fn) => { onUnauthorized = fn }

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status
    const isAuthCall = error.config?.url?.includes('/api/auth/login') || error.config?.url?.includes('/api/auth/register')
    if (status === 401 && !isAuthCall && onUnauthorized) onUnauthorized()

    let message = error.response?.data?.message
    if (!message) {
      if (error.code === 'ECONNABORTED') message = 'The server took too long to respond'
      else if (!error.response) message = 'Cannot reach the server. Check your connection.'
      else message = 'Something went wrong'
    }
    const err = new Error(message)
    err.status = status
    err.validationErrors = error.response?.data?.validationErrors
    return Promise.reject(err)
  }
)

export default api
