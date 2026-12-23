export type SessionLanguage = {
  language: number
  langCode: string
  langName: string
  isFromRtl: boolean
}
export type LanguageOption = SessionLanguage & { isDefault: boolean }
export type LanguageResources = Record<string, Record<string, string>>
type Preference = { languagePreference?: number | null; languageVersion?: string }
export type Login = Partial<SessionLanguage> &
  Preference & { token: string; userName: string; nickName: string; expiresIn: number }
type Grant = { id: number; appsCode: string; appsName: string; webUrl?: string | null }
export type SystemLink = { key: string; name: string; href: string | null }
type App = 'BASE' | 'BZSS'

// 兼容尚未返回语言的旧网关，保留完整且有效的语言字段。
export function sessionLanguage(data: Partial<SessionLanguage>): Partial<SessionLanguage> {
  const { language, langCode, langName, isFromRtl } = data
  return typeof language === 'number' &&
    Number.isSafeInteger(language) &&
    language >= 0 &&
    typeof langCode === 'string' &&
    langCode &&
    typeof langName === 'string' &&
    typeof isFromRtl === 'boolean'
    ? { language, langCode, langName, isFromRtl }
    : {}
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
  if (typeof location !== 'undefined' && ['localhost', '127.0.0.1'].includes(location.hostname)) {
    gateway = gateway.replace(
      /^(https?:\/\/)(localhost|127\.0\.0\.1)(?=[:/]|$)/,
      (_, scheme) => scheme + location.hostname
    )
  }
  const root =
    gateway
      .trim()
      .replace(/\/+$/, '')
      .replace(/\/(base\/)?api$/, '') + '/base/api/auth'
  let current: Login | null = null
  let renewAt = 0
  let pending: Promise<Login> | undefined
  let generation = 0
  let busy = false
  const listeners = new Set<() => void>()
  let channel: BroadcastChannel | undefined

  function publish(value: Login | null) {
    current = value
    listeners.forEach((listener) => listener())
  }

  async function request<T>(path: string, body?: unknown, restoring = false): Promise<T> {
    const read =
      path === 'me' || path === 'apps' || path === 'languages' || path === 'language-resources'
    const preference = path === 'language'
    const response = await fetch(root + '/' + path, {
      method: read ? 'GET' : preference ? 'PUT' : 'POST',
      credentials: read || preference ? 'omit' : 'include',
      cache: 'no-store',
      ...(typeof AbortSignal.timeout === 'function' ? { signal: AbortSignal.timeout(12000) } : {}),
      headers: {
        'X-LinkWin-App': app,
        ...(restoring ? { 'X-LinkWin-Restore': '1' } : {}),
        ...((read || preference || path === 'logout') && current
          ? { Authorization: 'Bearer ' + current.token }
          : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {})
      },
      body: body ? JSON.stringify(body) : null
    })
    const result = await response.json().catch(() => null)
    if (!response.ok || result?.code !== 0) {
      throw Object.assign(new Error(result?.message || '认证服务暂时不可用'), {
        status: response.ok ? result?.code : response.status
      })
    }
    return result.data
  }

  function restartSession() {
    // 业务系统使用 History 路由，静态站点可能无法直接响应业务路径。
    // 从入口重新启动，让应用恢复会话或跳转登录页。
    if (app === 'BZSS') location.replace('/')
    else location.reload()
  }

  function accept(data: Login, revision: number) {
    if (revision !== generation) throw new Error('会话已变化')
    if (!data?.token || !data.userName || !(data.expiresIn > 0)) throw new Error('登录响应无效')
    if (current && current.userName !== data.userName) {
      restartSession()
      throw new Error('账号已切换')
    }
    renewAt = Date.now() + (data.expiresIn - 90) * 1000
    publish(data)
    return data
  }

  function refresh(restoring = false) {
    const revision = generation
    return (pending ??= request<Login>('refresh', undefined, restoring)
      .then((data) => accept(data, revision))
      .finally(() => {
        pending = undefined
      }))
  }

  function reset() {
    onReset?.()
    generation++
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
        const me = await request<Partial<SessionLanguage> & Preference>('me')
        if (me?.langCode && active === current && revision === generation) {
          const next = {
            ...active,
            ...sessionLanguage(me),
            ...('languagePreference' in me ? { languagePreference: me.languagePreference } : {}),
            ...(me.languageVersion ? { languageVersion: me.languageVersion } : {})
          }
          if (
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
    let checking = false
    async function probe() {
      if (stopped || checking || current || !canRestore()) return
      checking = true
      const revision = generation
      try {
        const data = await request<Login>('refresh', undefined, true)
        if (stopped || current || revision !== generation || !canRestore()) return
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
        checking = false
      }
    }
    function onVisible() {
      if (!document.hidden) void probe()
    }
    const timer = window.setInterval(probe, 10_000)
    window.addEventListener('focus', onVisible)
    document.addEventListener('visibilitychange', onVisible)
    function stop() {
      if (stopped) return
      stopped = true
      window.clearInterval(timer)
      window.removeEventListener('focus', onVisible)
      document.removeEventListener('visibilitychange', onVisible)
    }
    return stop
  }

  return {
    watchLogin,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    async start() {
      // 同源标签只传递变更通知。跨端口应用在聚焦或定期校验会话时同步。
      if (typeof BroadcastChannel !== 'undefined' && !channel) {
        try {
          channel = new BroadcastChannel('linkwin-language')
          channel.onmessage = () => void check()
        } catch {
          /* 浏览器禁止跨标签通信时仍可通过 me 同步 */
        }
      }
      document.addEventListener('visibilitychange', check)
      window.addEventListener('focus', check)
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
      return accept(await request<Login>('login', values), revision)
    },
    async logout() {
      await request('logout')
      reset()
    },
    reset,
    read: () => current,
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
      if (!(await this.token()) || revision !== generation) throw new Error('会话已变化')
      const result = await request<LanguageResources>('language-resources')
      if (revision !== generation) throw new Error('会话已变化')
      return result
    },
    async languages() {
      if (!(await this.token())) throw new Error('请先登录')
      return request<LanguageOption[]>('languages')
    },
    async setLanguage(language: number | null) {
      const revision = generation
      if (!(await this.token()) || !current || revision !== generation) throw new Error('请先登录')
      const result = await request<LanguageOption>('language', { language })
      if (revision !== generation || !current) throw new Error('会话已变化')
      if (!sessionLanguage(result).langCode) throw new Error('语言响应无效')
      publish({ ...current, ...sessionLanguage(result), languagePreference: language })
      channel?.postMessage('change')
      return result
    },
    async listApps(): Promise<SystemLink[]> {
      const revision = generation
      if (!(await this.token())) throw new Error('请先登录')
      const grants = await request<Grant[]>('apps')
      if (revision !== generation) throw new Error('会话已变化')
      return grants
        .filter((item) => item.appsCode?.trim().toUpperCase() !== app)
        .map((item) => ({
          key: String(item.id),
          name: item.appsName?.trim() || item.appsCode || `应用 ${item.id}`,
          href: applicationUrl(item.webUrl)
        }))
    }
  }
}
