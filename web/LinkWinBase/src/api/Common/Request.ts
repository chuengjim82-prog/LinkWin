import { sso } from '@/sso'
import { getLanguage } from '@shared/i18n/languageStore'
import axios, {
  type AxiosInstance,
  type AxiosResponse,
  type InternalAxiosRequestConfig
} from 'axios'
import { message } from 'antd'
import type { ApiResponse } from '@/types/Common/Api'
import {
  StaleSessionError,
  assertCurrentRequestSession,
  clearSession,
  captureRequestSession,
  isCurrentRequestSession,
  type RequestSession
} from '@/auth/session'
import { loginRecovery } from '@/auth/recovery'
import {
  currentHashTarget,
  isLoginTarget,
  notifyRecoveryStorage,
  replaceWithLogin
} from '@/auth/loginRedirect'

function apiOrigin() {
  return (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '')
}

function isRelativeApiBase(raw: string) {
  return !raw || raw === '/api' || raw.endsWith('/api')
}

function resolveApiBaseURL() {
  const raw = apiOrigin()
  if (isRelativeApiBase(raw)) return raw || '/base/api'
  return `${raw}/base/api`
}

function resolveFileBaseURL() {
  const raw = apiOrigin()
  if (isRelativeApiBase(raw)) return '/file'
  return `${raw}/file`
}

const request = axios.create({
  baseURL: resolveApiBaseURL(),
  timeout: 30000
})

const fileRequest = axios.create({
  baseURL: resolveFileBaseURL(),
  timeout: 120000
})

const ERROR_MESSAGE_KEY = 'api-request-error'
const requestSessions = new WeakMap<object, RequestSession>()
const docsSessionChecks = new WeakMap<RequestSession, Promise<void>>()

export class ApiProtocolError extends Error {}

export function invalidApiResponse(): never {
  const error = new ApiProtocolError(getLanguage().ui('Message.InvalidResponse'))
  message.error({ content: error.message, key: ERROR_MESSAGE_KEY })
  throw error
}

// Docs 自身的认证故障也会返回 401。由 Base 确认会话是否过期，不重放原始业务请求。
function checkDocsSession(session: RequestSession) {
  const pending = docsSessionChecks.get(session)
  if (pending) return pending
  const check = apiGet<unknown>('/auth/me')
    .then(
      () => {
        if (isCurrentRequestSession(session))
          message.error({
            content: getLanguage().ui('Message.DocsAuthFailed'),
            key: ERROR_MESSAGE_KEY
          })
      },
      () => {
        // Base 的 401 由同一拦截器执行退出和回跳，其他错误也已由请求层处理。
      }
    )
    .finally(() => docsSessionChecks.delete(session))
  docsSessionChecks.set(session, check)
  return check
}

async function handleUnauthorized(
  config: InternalAxiosRequestConfig<unknown, unknown> | undefined
) {
  const session = config && requestSessions.get(config)
  if (!session) return false
  // 即使服务端再次签发相同 token，旧会话响应也不能清除新登录态。
  if (!isCurrentRequestSession(session)) return true
  if (session.record?.status !== 'authenticated') return false

  if (config?.url?.startsWith('/docs/api/')) {
    await checkDocsSession(session)
    return true
  }

  sso.reset()
  const userName = session.record.user.userName
  try {
    const result = await clearSession(session, () => {
      const target = currentHashTarget()
      if (!isLoginTarget(target)) {
        notifyRecoveryStorage(loginRecovery.save({ reason: 'expired', target, userName }))
      }
      replaceWithLogin()
    })
    // 已跳到登录页，不再重复提示过期；存储失败仍要说明原因。
    if (isCurrentRequestSession(result.session) && result.error) {
      message.error({ content: result.error.message, key: ERROR_MESSAGE_KEY })
    }
  } catch (error: unknown) {
    if (!(error instanceof StaleSessionError)) throw error
  }
  return true
}

function bindApiClient(client: AxiosInstance) {
  client.interceptors.request.use(async (config: InternalAxiosRequestConfig<unknown, unknown>) => {
    // 业务接口路径已包含网关前缀，避免再拼接 /base/api。
    if (
      client === request &&
      (config.url?.startsWith('/bzss/api/') || config.url?.startsWith('/docs/api/'))
    ) {
      const origin = apiOrigin()
      config.baseURL = isRelativeApiBase(origin) ? '' : origin
    }
    const session = captureRequestSession()
    assertCurrentRequestSession(session)
    requestSessions.set(config, session)
    if (session.record?.status === 'authenticated') {
      const token = await sso.token()
      assertCurrentRequestSession(session)
      if (!token) throw new StaleSessionError()
      config.headers.Authorization = `Bearer ${token}`
      if (client === request) config.headers.set('X-LinkWin-TimeZone', getLanguage().timeZone)
    }
    return config
  })
  client.interceptors.response.use(handleApiResponse, handleApiError)
}

bindApiClient(request)
bindApiClient(fileRequest)

function assertResponseSession(config: object | undefined) {
  const session = config && requestSessions.get(config)
  if (session) assertCurrentRequestSession(session)
}

async function handleApiResponse(response: AxiosResponse<unknown, unknown, object, unknown>) {
  assertResponseSession(response.config)
  if (response.config.responseType === 'blob') return response
  const data = response.data
  if (
    !data ||
    typeof data !== 'object' ||
    Array.isArray(data) ||
    !('code' in data) ||
    !Number.isInteger(data.code) ||
    ('message' in data && typeof data.message !== 'string')
  )
    return invalidApiResponse()
  if (data.code !== 0 && data.code !== 200) {
    const errorMessage = 'message' in data && typeof data.message === 'string' ? data.message : ''
    if (!(data.code === 401 && (await handleUnauthorized(response.config)))) {
      message.error({
        content: errorMessage || getLanguage().ui('Message.RequestError'),
        key: ERROR_MESSAGE_KEY
      })
    }
    return Promise.reject(new Error(errorMessage || getLanguage().ui('Message.RequestError')))
  }
  if (!Object.hasOwn(data, 'data')) return invalidApiResponse()
  return response
}

async function handleApiError(error: unknown) {
  if (axios.isCancel(error)) return Promise.reject(error)
  if (error instanceof StaleSessionError) return Promise.reject(error)
  const axiosError = axios.isAxiosError<unknown, unknown, unknown>(error) ? error : undefined
  assertResponseSession(axiosError?.config)
  const response = axiosError?.response
  const body = response?.data
  const errorMessage =
    body && typeof body === 'object' && 'message' in body && typeof body.message === 'string'
      ? body.message
      : ''
  if (response?.status === 401) {
    const handled = await handleUnauthorized(axiosError?.config)
    // 未登录时的空 401 不当成网络错误；服务端给出的说明仍要显示。
    if (!handled && errorMessage) {
      message.error({ content: errorMessage, key: ERROR_MESSAGE_KEY })
    }
  } else {
    message.error({
      content: errorMessage || getLanguage().ui('Message.NetworkError'),
      key: ERROR_MESSAGE_KEY
    })
  }
  return Promise.reject(
    error instanceof Error
      ? error
      : new Error(getLanguage().ui('Message.NetworkError'), { cause: error })
  )
}

// 响应、请求体和查询分别传入泛型，阻断 Axios 默认 any 进入自有接口。
type Response<T, D, Q> = AxiosResponse<ApiResponse<T>, D, object, Q>

export async function apiGet<T, Q = undefined>(
  url: string,
  params?: Q,
  signal?: AbortSignal
): Promise<T> {
  const res = await request.get<ApiResponse<T>, Response<T, never, Q>, never, Q>(url, {
    ...(params === undefined ? {} : { params }),
    ...(signal && { signal })
  })
  return res.data.data
}

export async function apiPost<T, D>(url: string, data: D): Promise<T> {
  const res = await request.post<ApiResponse<T>, Response<T, D, never>, D, never>(url, data)
  return res.data.data
}

export async function apiPut<T, D>(url: string, data: D): Promise<T> {
  const res = await request.put<ApiResponse<T>, Response<T, D, never>, D, never>(url, data)
  return res.data.data
}

export async function apiDelete<T>(url: string): Promise<T> {
  const res = await request.delete<ApiResponse<T>, Response<T, never, never>, never, never>(url)
  return res.data.data
}

export async function fileGet<T>(url: string, signal?: AbortSignal): Promise<T> {
  const res = await fileRequest.get<ApiResponse<T>, Response<T, never, never>, never, never>(
    url,
    signal ? { signal } : {}
  )
  return res.data.data
}

export async function filePost<T, D>(url: string, data: D): Promise<T> {
  const res = await fileRequest.post<ApiResponse<T>, Response<T, D, never>, D, never>(url, data)
  return res.data.data
}

export async function filePut<T, D>(url: string, data: D): Promise<T> {
  const res = await fileRequest.put<ApiResponse<T>, Response<T, D, never>, D, never>(url, data)
  return res.data.data
}

export async function fileDelete<T>(url: string): Promise<T> {
  const res = await fileRequest.delete<ApiResponse<T>, Response<T, never, never>, never, never>(url)
  return res.data.data
}

export async function fileDownload(url: string, fallback: string): Promise<Blob> {
  const res = await fileRequest.get<Blob, AxiosResponse<Blob, never, object, never>, never, never>(
    url,
    { responseType: 'blob' }
  )
  const header = res.headers['content-type']
  const type = typeof header === 'string' ? header : ''
  if (!type.includes('json')) return res.data
  const text = await res.data.text()
  let value: unknown
  try {
    value = JSON.parse(text)
  } catch {
    return new Blob([text], { type })
  }
  if (
    value &&
    typeof value === 'object' &&
    'code' in value &&
    typeof value.code === 'number' &&
    value.code !== 0
  ) {
    const errorMessage =
      'message' in value && typeof value.message === 'string' && value.message.trim()
        ? value.message
        : fallback
    message.error({ content: errorMessage, key: ERROR_MESSAGE_KEY })
    throw new Error(errorMessage)
  }
  return new Blob([text], { type })
}
