export type Choice = { value: number; label: string }
export type Target = 'users' | 'roles' | 'departments'
export type Query = {
  page: number
  size: number
  appsId?: number
  kind?: number
  priority?: number
  keyword?: string
  receiver?: string
  start?: string
  end?: string
}
export type Page<T> = { items: T[]; total: number }
export type Draft = {
  appsId: number
  msgTypei: number
  priorityi: number
  title: string
  content: string
  allUsers: boolean
  userIds?: number[]
  deptIds?: number[]
  roleIds?: number[]
}
export type Sent = {
  id: number
  appsId: number
  title: string
  content: string
  msgCode: string
  msgTypei: number
  priorityi: number
  bizNo?: string
  bizTable?: string
  bizId?: number
  sender: string
  createTime: string
  beginAt: string
  expireAt?: string
  recipients: number
  readCount: number
  handledCount: number
}
export type Receiver = {
  id: number
  userName?: string
  nickName?: string
  isRead: boolean
  readAt?: string
  isHandled: boolean
  handledAt?: string
  isDeleted: boolean
  deleteTime?: string
}
