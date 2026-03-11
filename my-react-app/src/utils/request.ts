import axios from 'axios'
import type { InternalAxiosRequestConfig } from 'axios'

const TOKEN_KEY = '美丽心灵登录token'
const AUTH_FREE_PATHS = ['/user/login', '/user/register']

function parseJwtPayload(token: string) {
  try {
    const payloadPart = token.split('.')[1]
    if (!payloadPart) return null
    const base64 = payloadPart.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    return JSON.parse(window.atob(padded)) as { exp?: number }
  } catch {
    return null
  }
}

function isTokenExpired(token: string) {
  const payload = parseJwtPayload(token)
  if (!payload || typeof payload.exp !== 'number') return false
  return Date.now() >= payload.exp * 1000
}

function clearTokenAndRedirect() {
  localStorage.removeItem(TOKEN_KEY)
  if (window.location.pathname !== '/login') {
    window.location.replace('/login')
  }
}

const instance = axios.create({
  baseURL: import.meta.env.VITE_BASE_PATH,
  timeout: 20000,
})

instance.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const currentPath = config.url || ''
    const skipAuth = AUTH_FREE_PATHS.some((path) => currentPath.includes(path))
    if (skipAuth) {
      return config
    }

    const token = localStorage.getItem(TOKEN_KEY)
    if (token) {
      if (isTokenExpired(token)) {
        clearTokenAndRedirect()
        return Promise.reject(new Error('Token expired'))
      }
      config.headers.Authorization = token
    }
    return config
  },
  (error: unknown) => Promise.reject(error),
)

instance.interceptors.response.use(
  (response) => response,
  (error: { response?: { status?: number } }) => {
    if (error?.response?.status === 401) {
      clearTokenAndRedirect()
    }
    return Promise.reject(error)
  },
)

export default instance
