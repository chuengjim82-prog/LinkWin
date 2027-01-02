import { getLanguage } from '@shared/i18n/languageStore'
import { currentZone } from '@shared/timeZone'
import { optionsCache } from '@/api/Common/OptionCache'
import { clearSession } from './session'
import { sso } from './sso'

type Envelope = {
  code?: number
  messageKey?: string
  message?: string
  data?: unknown
}

export function readEnvelope(value: unknown): Envelope {
  if (!value || typeof value !== 'object') return {}
  return {
    code: 'code' in value && typeof value.code === 'number' ? value.code : undefined,
    messageKey:
      'messageKey' in value && typeof value.messageKey === 'string' ? value.messageKey : undefined,
    message: 'message' in value && typeof value.message === 'string' ? value.message : undefined,
    data: 'data' in value ? value.data : undefined
  }
}
export class ApiError extends Error {
  status: number

  readonly messageKey?: string

  constructor(message: string, status: number, messageKey?: string) {
    super(message)
    this.status = status
    this.messageKey = messageKey
  }

  matches(key: string, original: string) {
    return this.messageKey ? this.messageKey === key : this.message === original
  }
}

export function resolveUrl(path: string) {
  const base = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '')
  if (!base) return path
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}

export function api<T>(path: string, init?: RequestInit): Promise<T>
export async function api(path: string, init: RequestInit = {}): Promise<unknown> {
  const headers = new Headers(init.headers)
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json')
  const token = await sso.token()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
    headers.set('X-LinkWin-TimeZone', currentZone())
  }

  const response = await fetch(resolveUrl(path), { ...init, headers })
  const body = readEnvelope(await response.json().catch(() => null))
  if (response.status === 401 || body.code === 401) {
    // 单据服务可能独立重启或配置不一致，仅在登录服务确认失效后清除会话。
    if (path.startsWith('/docs/api/') && token && !(await sso.confirmExpired(token))) {
      throw new ApiError(getLanguage().ui('Message.DraftAuth'), 503)
    }
    clearSession()
    throw new ApiError(
      body.message || getLanguage().ui('Message.FileExpired'),
      401,
      body.messageKey
    )
  }
  if (!response.ok || body.code !== 0) {
    throw new ApiError(
      body.message || getLanguage().ui('Message.RequestError'),
      response.status,
      body.messageKey
    )
  }
  const method = init.method?.toUpperCase()
  if (method && method !== 'GET' && !path.endsWith('/search'))
    optionsCache.invalidate(path.split('?')[0])
  return body.data
}
