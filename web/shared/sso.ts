import type { CommonKey } from './i18n/common'
export type TimeZoneOption = { code: string; name: string }
export type SessionLanguage = {
  language: number
  langCode: string
  langName: string
  isFromRtl: boolean
}
export type LanguageOption = SessionLanguage & { isDefault: boolean }
export type LanguageResources = Record<string, Record<string, string>>
type Preference = {
  timeZone?: string | null
  avatarId?: number
  languagePreference?: number | null
  languageVersion?: string
}
export type Login = Partial<SessionLanguage> &
  Preference & {
    token: string
    userName: string
    nickName: string
    expiresIn: number
  }
export type PasswordChange = { oldPassword: string; newPassword: string }
type Grant = {
  id: number
  appsCode: string
  appsName?: string | null
  webUrl?: string | null
}
export type SystemLink = { key: string; name: string; href: string | null }
type App = 'BASE' | 'BZSS' | 'FMIS'
type SessionChange = 'login' | 'logout'

/** 登录已被另一标签页的会话变更取代，无需再显示失败提示。 */
export class SupersededLoginError extends Error {
  constructor() {
    super('登录请求已过期')
  }
}

function isObject(value: unknown): value is object {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function isLanguage(value: unknown): value is SessionLanguage {
  return (
    isObject(value) &&
    'language' in value &&
    typeof value.language === 'number' &&
    Number.isSafeInteger(value.language) &&
    value.language >= 0 &&
    'langCode' in value &&
    typeof value.langCode === 'string' &&
    !!value.langCode &&
    'langName' in value &&
    typeof value.langName === 'string' &&
    'isFromRtl' in value &&
    typeof value.isFromRtl === 'boolean'
  )
}

// 兼容尚未返回语言的旧网关，保留完整且有效的语言字段。
export function sessionLanguage(data: unknown): Partial<SessionLanguage> {
  if (!isLanguage(data)) return {}
  const { language, langCode, langName, isFromRtl } = data
  return { language, langCode, langName, isFromRtl }
}

function preferences(value: object): Preference {
  const result: Preference = {
    timeZone: 'timeZone' in value && typeof value.timeZone === 'string' ? value.timeZone : null
  }
  if (
    'avatarId' in value &&
    typeof value.avatarId === 'number' &&
    Number.isSafeInteger(value.avatarId) &&
    value.avatarId >= 0
  )
    result.avatarId = value.avatarId
  if (
    'languagePreference' in value &&
    (value.languagePreference === null || typeof value.languagePreference === 'number')
  )
    result.languagePreference = value.languagePreference
  if ('languageVersion' in value && typeof value.languageVersion === 'string')
    result.languageVersion = value.languageVersion
  return result
}

function isResources(value: unknown): value is LanguageResources {
  return (
    isObject(value) &&
    Object.values(value).every(
      (group: unknown) =>
        isObject(group) && Object.values(group).every((text: unknown) => typeof text === 'string')
    )
  )
}

function isGrant(value: unknown): value is Grant {
  return (
    isObject(value) &&
    'id' in value &&
    typeof value.id === 'number' &&
    'appsCode' in value &&
    typeof value.appsCode === 'string' &&
    (!('appsName' in value) || value.appsName == null || typeof value.appsName === 'string') &&
    (!('webUrl' in value) || value.webUrl == null || typeof value.webUrl === 'string')
  )
}

function applicationUrl(value: string | null | undefined) {
  if (!value?.trim()) return null
  try {
    const url = new URL(value.trim())
    if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) return null
    return url.href
  } catch {
    return null
  }
}

export function createSso(app: App, gateway: string, onReset?: () => void) {
  let guestLanguage: (() => string) | undefined
  let translate: ((key: CommonKey) => string) | undefined
  const notice = (key: CommonKey, fallback: string) => translate?.(key) ?? fallback
  if (typeof location !== 'undefined' && ['localhost', '127.0.0.1'].includes(location.hostname)) {
    gateway = gateway.replace(
      /^(https?:\/\/)(localhost|127\.0\.0\.1)(?=[:/]|$)/,
      (_, scheme) => scheme + location.hostname
    )
  }
  const origin = gateway
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/(base\/)?api$/, '')
  const root = origin + '/base/api/auth'
  const avatarUrl = origin + '/file/api/file/avatar'
  let current: Login | null = null
  let renewAt = 0
  let pending: Promise<Login> | undefined
  let generation = 0
  let busy = false
  const listeners = new Set<() => void>()
  let channel: BroadcastChannel | undefined
  let authChannel: BroadcastChannel | undefined
  let signingIn: AbortController | undefined
  const changeKey = 'linkwin-auth-change:v1:' + app

  // 只共享操作类型与随机版本。恢复账号必须由本页携带网关 Cookie 重新验证。
  function readChange() {
    try {
      return window.localStorage.getItem(changeKey)
    } catch {
      return null
    }
  }

  let observed = readChange()
  let onRemoteChange: ((kind: SessionChange) => void) | undefined

  function synchronizeChange() {
    const change = readChange()
    if (!change || change === observed) return false
    observed = change
    onRemoteChange?.(change.startsWith('login:') ? 'login' : 'logout')
    return true
  }

  function announce(kind: SessionChange) {
    try {
      const value = kind + ':' + crypto.getRandomValues(new Uint32Array(4)).join('-')
      window.localStorage.setItem(changeKey, value)
      observed = value
    } catch {
      // 存储不可用时仍可通知同源标签页。通知失败不影响本页已完成的操作。
      try {
        authChannel?.postMessage(kind)
      } catch {
        /* 仍可在获得焦点时和定时检查时恢复 */
      }
    }
  }

  function publish(value: Login | null) {
    current = value
    listeners.forEach((listener) => listener())
  }

  async function request(
    path: string,
    body?: unknown,
    restoring = false,
    signal?: AbortSignal
  ): Promise<unknown> {
    const inbox = path.startsWith('msg/message')
    const read =
      (inbox && !body) ||
      path === 'me' ||
      path === 'apps' ||
      path === 'time-zones' ||
      path === 'languages' ||
      path === 'language-resources'
    const upload = path === 'avatar' && body instanceof FormData
    const preference = path === 'time-zone' || path === 'language' || path === 'avatar'
    const response = await fetch(
      upload ? avatarUrl : inbox ? origin + '/base/api/' + path : root + '/' + path,
      {
        method: read ? 'GET' : preference && !upload ? 'PUT' : 'POST',
        credentials: read || preference || inbox ? 'omit' : 'include',
        cache: 'no-store',
        signal:
          signal ?? (typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(12000) : null),
        headers: {
          'X-LinkWin-App': app,
          ...(path === 'login' && guestLanguage ? { 'X-LinkWin-Language': guestLanguage() } : {}),
          ...(restoring ? { 'X-LinkWin-Restore': '1' } : {}),
          ...((read || preference || inbox || path === 'logout' || path === 'change-password') &&
          current
            ? { Authorization: 'Bearer ' + current.token }
            : {}),
          ...(body && !upload ? { 'Content-Type': 'application/json' } : {})
        },
        body: upload ? body : body ? JSON.stringify(body) : null
      }
    )
    const result: unknown = await response.json().catch(() => null)
    const code = isObject(result) && 'code' in result ? result.code : undefined
    if (!response.ok || code !== 0) {
      const detail =
        isObject(result) && 'message' in result && typeof result.message === 'string'
          ? result.message
          : ''
      throw Object.assign(
        new Error(detail || notice('Message.AuthUnavailable', '认证服务暂时不可用')),
        {
          messageKey:
            isObject(result) && 'messageKey' in result && typeof result.messageKey === 'string'
              ? result.messageKey
              : undefined,
          status: response.ok ? code : response.status
        }
      )
    }
    return isObject(result) && 'data' in result ? result.data : undefined
  }

  function restartSession() {
    // 业务系统使用 History 路由，静态站点可能无法直接响应业务路径。
    // 从入口重新启动，让应用恢复会话或跳转登录页。
    if (app !== 'BASE') location.replace('/')
    else location.reload()
  }

  function accept(data: unknown, revision: number): Login {
    if (revision !== generation) throw new Error(notice('Message.SessionChanged', '会话已变化'))
    if (
      !isObject(data) ||
      !('token' in data) ||
      typeof data.token !== 'string' ||
      !data.token.trim() ||
      !('userName' in data) ||
      typeof data.userName !== 'string' ||
      !data.userName.trim() ||
      !('expiresIn' in data) ||
      typeof data.expiresIn !== 'number' ||
      !(data.expiresIn > 0)
    )
      throw new Error(notice('Message.LoginInvalid', '登录响应无效'))
    if (current && current.userName !== data.userName) {
      restartSession()
      throw new Error(notice('Message.AccountChanged', '账号已切换'))
    }
    renewAt = Date.now() + (data.expiresIn - 90) * 1000
    const session = {
      token: data.token,
      userName: data.userName,
      nickName: 'nickName' in data && typeof data.nickName === 'string' ? data.nickName : '',
      expiresIn: data.expiresIn,
      ...sessionLanguage(data),
      ...preferences(data)
    }
    publish(session)
    return session
  }

  function refresh(restoring = false) {
    const revision = generation
    return (pending ??= request('refresh', undefined, restoring)
      .then((data) => accept(data, revision))
      .finally(() => {
        pending = undefined
      }))
  }

  function reset() {
    generation++
    signingIn?.abort()
    signingIn = undefined
    onReset?.()
    publish(null)
  }

  async function check() {
    if (!current || busy || document.hidden) return
    const revision = generation
    busy = true
    try {
      if (Date.now() >= renewAt) await refresh()
      else {
        const active = current
        const me = await request('me')
        if (isLanguage(me) && active === current && revision === generation) {
          const next = {
            ...active,
            ...sessionLanguage(me),
            ...preferences(me)
          }
          if (
            next.timeZone !== active.timeZone ||
            next.avatarId !== active.avatarId ||
            next.language !== active.language ||
            next.langCode !== active.langCode ||
            next.langName !== active.langName ||
            next.isFromRtl !== active.isFromRtl ||
            next.languagePreference !== active.languagePreference ||
            next.languageVersion !== active.languageVersion
          )
            publish(next)
        }
      }
    } catch (e) {
      if (revision === generation && denied(e)) {
        reset()
        restartSession()
      }
    } finally {
      busy = false
    }
  }

  function denied(e: unknown) {
    return e instanceof Error && 'status' in e && (e.status === 401 || e.status === 403)
  }

  // 仅由登录页订阅。手动登录或退出会改变 generation，旧请求不能覆盖新会话。
  function watchLogin(canRestore: () => boolean, onLogin: (login: Login) => Promise<void> | void) {
    let stopped = false
    let checking: number | undefined
    async function probe() {
      if (stopped || checking === generation || signingIn || current || !canRestore()) return
      const revision = generation
      checking = revision
      const before = readChange()
      try {
        const data = await request('refresh', undefined, true)
        if (
          stopped ||
          current ||
          revision !== generation ||
          readChange() !== before ||
          !canRestore()
        )
          return
        const login = accept(data, revision)
        try {
          await onLogin(login)
          stop()
        } catch {
          if (revision === generation && current === login) reset()
        }
      } catch {
        // 未登录、无授权或网络暂不可用时保留表单，下一轮再检查。
      } finally {
        if (checking === revision) checking = undefined
      }
    }
    function onChange(kind: SessionChange) {
      if (stopped || current || !canRestore()) return
      // 包括正在提交的旧登录和仍在途的自动恢复。退出通知只作废请求，不自动登录。
      reset()
      if (kind === 'login') void probe()
    }
    function onStorage(event: StorageEvent) {
      // 标签页恢复运行时，通知可能已落后于本地最新一次手动提交。
      if (event.key === changeKey) synchronizeChange()
    }
    function onMessage(event: MessageEvent<unknown>) {
      if (event.data === 'login' || event.data === 'logout') onChange(event.data)
    }
    function onVisible() {
      if (!document.hidden) void probe()
    }
    const timer = window.setInterval(probe, 10_000)
    onRemoteChange = onChange
    window.addEventListener('storage', onStorage)
    authChannel?.addEventListener('message', onMessage)
    window.addEventListener('focus', onVisible)
    document.addEventListener('visibilitychange', onVisible)
    function stop() {
      if (stopped) return
      stopped = true
      if (onRemoteChange === onChange) onRemoteChange = undefined
      window.clearInterval(timer)
      window.removeEventListener('storage', onStorage)
      authChannel?.removeEventListener('message', onMessage)
      window.removeEventListener('focus', onVisible)
      document.removeEventListener('visibilitychange', onVisible)
    }
    return stop
  }

  return {
    watchLogin,
    setMessageResolver(resolve: (key: CommonKey) => string, language?: () => string) {
      guestLanguage = language
      translate = resolve
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    async start() {
      // 同源标签只传递变更通知。跨端口应用在聚焦或定期校验会话时同步。
      if (typeof window.BroadcastChannel === 'function' && !channel) {
        try {
          channel = new BroadcastChannel('linkwin-language')
          channel.onmessage = () => void check()
          authChannel = new BroadcastChannel(changeKey)
        } catch {
          /* 浏览器禁止跨标签通信时仍可通过 me 同步 */
        }
      }
      const verify = () => void check()
      document.addEventListener('visibilitychange', verify)
      window.addEventListener('focus', verify)
      window.setInterval(check, 30000)
      try {
        return await refresh(true)
      } catch (e) {
        if (e instanceof Error && 'status' in e && e.status === 401) return null
        throw e
      }
    },
    async login(values: { userName: string; password: string }) {
      reset()
      const revision = generation
      observed = readChange()
      const controller = new AbortController()
      signingIn = controller
      const timer = setTimeout(() => controller.abort(), 12000)
      let data: unknown
      try {
        data = await request('login', values, false, controller.signal)
      } catch (error) {
        if (revision !== generation || synchronizeChange()) throw new SupersededLoginError()
        throw error
      } finally {
        clearTimeout(timer)
        if (signingIn === controller) signingIn = undefined
      }
      // 后台页可能尚未处理 storage 事件，写入内存前再核对共享版本并主动恢复。
      if (revision !== generation || synchronizeChange()) throw new SupersededLoginError()
      const login = accept(data, revision)
      announce('login')
      return login
    },
    async logout() {
      await request('logout')
      reset()
      announce('logout')
    },
    async uploadAvatar(file: File) {
      const revision = generation
      if (!(await this.token()) || !current || revision !== generation)
        throw new Error(notice('Message.LoginFirst', '请先登录'))
      const body = new FormData()
      body.append('file', file)
      const avatarId = await request('avatar', body)
      if (revision !== generation || !current)
        throw new Error(notice('Message.SessionChanged', '会话已变化'))
      if (typeof avatarId !== 'number' || !Number.isSafeInteger(avatarId) || avatarId <= 0)
        throw new Error(notice('Message.AvatarResponse', '头像文件响应无效'))
      await request('avatar', { avatarId })
      if (revision !== generation || !current)
        throw new Error(notice('Message.SessionChanged', '会话已变化'))
      publish({ ...current, avatarId })
      channel?.postMessage('change')
    },
    async avatarImage(id: number, signal: AbortSignal) {
      const revision = generation
      const token = await this.token()
      if (!token || current?.avatarId !== id || revision !== generation)
        throw new Error(notice('Message.SessionChanged', '会话已变化'))
      const response = await fetch(avatarUrl + '/' + id, {
        signal,
        credentials: 'omit',
        cache: 'no-store',
        headers: { Authorization: 'Bearer ' + token, 'X-LinkWin-App': app }
      })
      if (!response.ok || revision !== generation)
        throw new Error(notice('Message.AvatarRead', '头像读取失败'))
      const image = await response.blob()
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(image.type))
        throw new Error(notice('Message.AvatarContentInvalid', '无效的头像'))
      return image
    },
    async changePassword({ oldPassword, newPassword }: PasswordChange) {
      const revision = generation
      if (!(await this.token()) || !current || revision !== generation)
        throw new Error(notice('Message.SessionChanged', '会话已变化'))
      const userName = current.userName
      try {
        await request('change-password', { oldPassword, newPassword })
      } catch (error) {
        if (
          revision === generation &&
          error instanceof Error &&
          'status' in error &&
          error.status === 401
        ) {
          reset()
          restartSession()
        }
        throw error
      }
      if (revision !== generation) throw new Error(notice('Message.SessionChanged', '会话已变化'))
      // 改密接口已撤销会话并清除刷新 Cookie，无需再次请求退出。
      reset()
      announce('logout')
      return userName
    },
    reset,
    read: () => current,
    async inbox(path: string, write = false, signal?: AbortSignal) {
      const revision = generation
      if (!(await this.token()) || revision !== generation)
        throw new Error(notice('Message.SessionChanged', '会话已变化'))
      const data = await request('msg/message' + path, write ? {} : undefined, false, signal)
      if (revision !== generation) throw new Error(notice('Message.SessionChanged', '会话已变化'))
      return data
    },
    async confirmExpired(token: string) {
      const revision = generation
      if (!current || token !== current.token) return false
      try {
        await request('me')
        return false
      } catch (e) {
        return (
          revision === generation &&
          current?.token === token &&
          e instanceof Error &&
          'status' in e &&
          e.status === 401
        )
      }
    },
    async token() {
      if (!current) return undefined
      if (Date.now() >= renewAt) {
        const revision = generation
        try {
          await refresh()
        } catch (e) {
          if (revision === generation && denied(e)) {
            reset()
            restartSession()
          }
          throw e
        }
      }
      return current?.token
    },
    async resources() {
      const revision = generation
      if (!(await this.token()) || revision !== generation)
        throw new Error(notice('Message.SessionChanged', '会话已变化'))
      const result = await request('language-resources')
      if (revision !== generation) throw new Error(notice('Message.SessionChanged', '会话已变化'))
      if (!isResources(result))
        throw new Error(notice('Message.ResourcesResponse', '语言资源响应无效'))
      return result
    },
    async timeZones() {
      const revision = generation
      if (!(await this.token()) || revision !== generation)
        throw new Error(notice('Message.LoginFirst', '请先登录'))
      const result = await request('time-zones')
      if (!Array.isArray(result) || revision !== generation)
        throw new Error(notice('Message.TimeZoneResponse', '时区响应无效'))
      return result.filter(
        (item: unknown): item is TimeZoneOption =>
          isObject(item) &&
          'code' in item &&
          typeof item.code === 'string' &&
          'name' in item &&
          typeof item.name === 'string'
      )
    },
    async setTimeZone(timeZone: string | null) {
      const revision = generation
      if (!(await this.token()) || revision !== generation)
        throw new Error(notice('Message.LoginFirst', '请先登录'))
      await request('time-zone', { timeZone })
      if (revision !== generation || !current)
        throw new Error(notice('Message.SessionChanged', '会话已变化'))
      publish({ ...current, timeZone })
      channel?.postMessage('change')
    },
    async languages() {
      if (!(await this.token())) throw new Error(notice('Message.LoginFirst', '请先登录'))
      const result = await request('languages')
      if (!Array.isArray(result))
        throw new Error(notice('Message.LanguageResponse', '语言响应无效'))
      return result.filter(isLanguage).map((item): LanguageOption => ({
        ...item,
        isDefault: 'isDefault' in item && item.isDefault === true
      }))
    },
    async setLanguage(language: number | null) {
      const revision = generation
      if (!(await this.token()) || !current || revision !== generation)
        throw new Error(notice('Message.LoginFirst', '请先登录'))
      const result = await request('language', { language })
      if (revision !== generation || !current)
        throw new Error(notice('Message.SessionChanged', '会话已变化'))
      if (!isLanguage(result)) throw new Error(notice('Message.LanguageResponse', '语言响应无效'))
      publish({
        ...current,
        ...sessionLanguage(result),
        languagePreference: language
      })
      channel?.postMessage('change')
      return result
    },
    async listApps(): Promise<SystemLink[]> {
      const revision = generation
      if (!(await this.token())) throw new Error(notice('Message.LoginFirst', '请先登录'))
      const grants = await request('apps')
      if (revision !== generation) throw new Error(notice('Message.SessionChanged', '会话已变化'))
      if (!Array.isArray(grants)) throw new Error(notice('Message.AppResponse', '应用响应无效'))
      return grants
        .filter(isGrant)
        .filter((item) => item.appsCode?.trim().toUpperCase() !== app)
        .map((item) => ({
          key: String(item.id),
          name:
            item.appsName?.trim() || item.appsCode || notice('Form.App', '应用') + ' ' + item.id,
          href: applicationUrl(item.webUrl)
        }))
    }
  }
}
