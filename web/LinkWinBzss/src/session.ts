const key = 'linkwin-bzss-session'

export type Session = {
  token: string
  userName: string
  nickName: string
}

export function readSession(): Session | null {
  const raw = sessionStorage.getItem(key)
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as Session
    if (!value.token) return null
    return value
  } catch {
    return null
  }
}

export function writeSession(session: Session) {
  sessionStorage.setItem(key, JSON.stringify(session))
}

export function clearSession() {
  sessionStorage.removeItem(key)
}
