import type { PagedQuery } from '@/types/Common/Api'
export interface UserGrant {
  appsId: number
  isAdmin: boolean
  begDate: string | null
  endDate: string | null
}
export interface UserDto {
  employeeId?: number
  employeeName?: string | null
  companyName?: string | null
  departmentName?: string | null
  grantedApps?: string | null
  language: number | null
  languageName: string | null
  id: number
  userName: string
  nickName: string
  avatarId: number
  phone: string
  email: string
  isAdmin: boolean
  isActived: boolean
  remark: string | null
  isDeleted: boolean
  creatorId: number
  creatorNic: string
  createTime: string
  updaterId: number | null
  updaterNic: string | null
  updateTime: string | null
  deleterId: number | null
  deleterNic: string | null
  deleteTime: string | null
}

export interface UserCreateDto {
  language?: number | null
  appIds?: number[]
  employeeId?: number
  grants?: UserGrant[]
  userName: string
  nickName: string
  password: string
  phone: string
  email: string
  isAdmin: boolean
  isActived: boolean
  remark: string | null
}

export interface UserUpdateDto {
  language?: number | null
  appIds?: number[]
  employeeId?: number
  grants?: UserGrant[]
  userName: string
  nickName: string
  password?: string | null
  phone: string
  email: string
  isAdmin: boolean
  isActived: boolean
  remark: string | null
}

export type UserQueryDto = PagedQuery

export interface UserAppOption {
  id: number
  appsCode: string | null
  appsName: string | null
  granted: boolean
  isAdmin?: boolean
  begDate?: string | null
  endDate?: string | null
}
