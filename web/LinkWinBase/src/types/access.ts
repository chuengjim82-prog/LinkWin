export type ManagedApp = { id: number; name: string; canDelegate: boolean }
export type Member = {
  id: number
  userName: string
  nickName: string
  isActived: boolean
  granted: boolean
  isAdmin: boolean
  begDate: string | null
  endDate: string | null
  editable: boolean
}
export type SessionRow = {
  id: string
  userName: string
  nickName: string
  loginTime: string
  lastActiveTime: string
  expireTime: string
  current: boolean
}
export type GrantInput = Pick<Member, 'granted' | 'isAdmin' | 'begDate' | 'endDate'>
