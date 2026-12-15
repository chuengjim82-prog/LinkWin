import { optionsCache } from './api/optionCache'
import { clearSession } from './session'
import { sso } from './sso'

type Envelope<T> = {
  code?: number
  message?: string
  data?: T
}

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export function resolveUrl(path: string) {
  const base = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '')
  if (!base) return path
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json')
  const token = await sso.token()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const response = await fetch(resolveUrl(path), { ...init, headers })
  const body = (await response.json().catch(() => ({}))) as Envelope<T>
  if (response.status === 401 || body.code === 401) {
    clearSession()
    throw new ApiError(body.message || '登录已失效', 401)
  }
  if (!response.ok || body.code !== 0) {
    throw new ApiError(body.message || '请求失败', response.status)
  }
  const method = init.method?.toUpperCase()
  if (method && method !== 'GET' && !path.endsWith('/search'))
    optionsCache.invalidate(path.split('?')[0])
  return body.data as T
}
