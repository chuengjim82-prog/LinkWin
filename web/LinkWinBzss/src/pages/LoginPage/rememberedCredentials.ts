const REMEMBERED_CREDENTIALS_KEY = 'linkwin-bzss-remembered-credentials:v1'
const INVALID_RECORD_MESSAGE = 'Login.Invalid'

export type LoginCredentials = {
  userName: string
  password: string
}

type RememberedCredentials = {
  raw: string | null
  credentials: LoginCredentials | null
  error: 'Login.Invalid' | 'Login.Read' | null
}

/** 密码记录独立于登录会话，退出和会话过期不会删除它。 */
export function readRememberedCredentials(): RememberedCredentials {
  let raw: string | null
  try {
    raw = localStorage.getItem(REMEMBERED_CREDENTIALS_KEY)
  } catch {
    return {
      raw: null,
      credentials: null,
      error: 'Login.Read'
    }
  }
  if (raw === null) return { raw, credentials: null, error: null }
  try {
    const value: unknown = JSON.parse(raw)
    // 撤销标记不包含账号密码；每次清除使用不同标记，避免旧请求把空记录误认成未变化。
    if (
      value &&
      typeof value === 'object' &&
      'version' in value &&
      value.version === 1 &&
      'cleared' in value &&
      typeof value.cleared === 'string' &&
      value.cleared
    )
      return { raw, credentials: null, error: null }
    if (
      !value ||
      typeof value !== 'object' ||
      !('version' in value) ||
      value.version !== 1 ||
      !('userName' in value) ||
      typeof value.userName !== 'string' ||
      !value.userName.trim() ||
      !('password' in value) ||
      typeof value.password !== 'string' ||
      !value.password
    ) {
      return { raw, credentials: null, error: INVALID_RECORD_MESSAGE }
    }
    return { raw, credentials: { userName: value.userName, password: value.password }, error: null }
  } catch {
    return { raw, credentials: null, error: INVALID_RECORD_MESSAGE }
  }
}

export function saveRememberedCredentials(
  credentials: LoginCredentials,
  expectedRaw: string | null,
  isCurrent: () => boolean
) {
  // 登录完成前用户可能已取消勾选，或另一个标签页改写了记录；两种情况都不覆盖。
  if (!isCurrent() || localStorage.getItem(REMEMBERED_CREDENTIALS_KEY) !== expectedRaw) return
  localStorage.setItem(
    REMEMBERED_CREDENTIALS_KEY,
    JSON.stringify({ version: 1, userName: credentials.userName, password: credentials.password })
  )
}

export function clearRememberedCredentials(userName?: string) {
  if (userName !== undefined) {
    const { credentials, error } = readRememberedCredentials()
    if (error) throw new Error(error)
    if (credentials?.userName.trim().toLowerCase() !== userName.trim().toLowerCase()) return
  }
  const cleared = Array.from(crypto.getRandomValues(new Uint32Array(4)), (part) =>
    part.toString(16).padStart(8, '0')
  ).join('')
  localStorage.setItem(REMEMBERED_CREDENTIALS_KEY, JSON.stringify({ version: 1, cleared }))
}

export function subscribeRememberedCredentials(listener: (value: RememberedCredentials) => void) {
  const synchronize = () => listener(readRememberedCredentials())
  const onStorage = (event: StorageEvent) => {
    if (event.key !== REMEMBERED_CREDENTIALS_KEY && event.key !== null) return
    try {
      if (event.storageArea !== localStorage) return
    } catch {
      // 读取函数会返回存储错误，由页面统一提示。
    }
    synchronize()
  }
  window.addEventListener('storage', onStorage)
  // 补上首次读取与订阅之间发生的变化；回调只同步勾选状态，不覆盖用户输入。
  synchronize()
  return () => window.removeEventListener('storage', onStorage)
}
