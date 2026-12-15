export type Login = { token: string; userName: string; nickName: string; expiresIn: number }
type Grant = { appsCode: string; appsName: string }
type App = 'BASE' | 'BZSS'

export function createSso(app: App, gateway: string, otherUrl?: string, onReset?: () => void) {
  if (typeof location !== 'undefined' && ['localhost', '127.0.0.1'].includes(location.hostname)) {
    gateway = gateway.replace(/^(https?:\/\/)(localhost|127\.0\.0\.1)(?=[:/]|$)/, (_, scheme) => scheme + location.hostname)
  }
  const root = gateway.trim().replace(/\/+$/, '').replace(/\/(base\/)?api$/, '') + '/base/api/auth'
  let current: Login | null = null
  let renewAt = 0
  let pending: Promise<Login> | undefined
  let generation = 0
  let busy = false

  async function request<T>(path: string, body?: unknown, restoring = false): Promise<T> {
    const read = path === 'me' || path === 'apps'
    const response = await fetch(root + '/' + path, {
      method: read ? 'GET' : 'POST',
      credentials: read ? 'omit' : 'include',
      cache: 'no-store',
      ...(typeof AbortSignal.timeout === 'function' ? { signal: AbortSignal.timeout(12000) } : {}),
      headers: {
        'X-LinkWin-App': app,
        ...(restoring ? { 'X-LinkWin-Restore': '1' } : {}),
        ...((read || path === 'logout') && current ? { Authorization: 'Bearer ' + current.token } : {}),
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

  function accept(data: Login, revision: number) {
    if (revision !== generation) throw new Error('会话已变化')
    if (!data?.token || !data.userName || !(data.expiresIn > 0)) throw new Error('登录响应无效')
    if (current && current.userName !== data.userName) {
      location.reload()
      throw new Error('账号已切换')
    }
    current = data
    renewAt = Date.now() + (data.expiresIn - 90) * 1000
    return data
  }

  function refresh(restoring = false) {
    const revision = generation
    return (pending ??= request<Login>('refresh', undefined, restoring)
      .then(data => accept(data, revision))
      .finally(() => { pending = undefined }))
  }

  function reset() {
    onReset?.()
    generation++
    current = null
  }

  async function check() {
    if (!current || busy || document.hidden) return
    const revision = generation
    busy = true
    try {
      if (Date.now() >= renewAt) await refresh()
      else await request('me')
    } catch (e) {
      if (revision === generation && denied(e)) {
        reset()
        location.reload()
      }
    } finally { busy = false }
  }

  function denied(e: unknown) {
    return e instanceof Error && 'status' in e && (e.status === 401 || e.status === 403)
  }

  return {
    async start() {
      document.addEventListener('visibilitychange', check)
      window.addEventListener('focus', check)
      window.setInterval(check, 30000)
      try { return await refresh(true) }
      catch (e) {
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
        try { await refresh() }
        catch (e) {
          if (denied(e)) { reset(); location.reload() }
          throw e
        }
      }
      return current?.token
    },
    async switchApp() {
      const other = app === 'BASE' ? 'BZSS' : 'BASE'
      await this.token()
      const grants = await request<Grant[]>('apps')
      if (!grants.some(item => item.appsCode === other)) throw new Error('当前账号未获目标系统授权')
      const url = new URL(otherUrl || location.origin)
      if (!otherUrl) url.port = other === 'BASE' ? '6670' : '6680'
      if (!['http:', 'https:'].includes(url.protocol)) throw new Error('系统地址配置无效')
      location.assign(url.href)
    }
  }
}
