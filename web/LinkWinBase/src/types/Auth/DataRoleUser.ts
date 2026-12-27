import type { PagedQuery } from '@/types/Common/Api'
export interface DataRoleUserDto {
  id: number
  roleId: number
  userId: number
  isDeleted: boolean
  creatorId: number
  creatorNic: string
  createTime: string
  deleterId: number | null
  deleterNic: string | null
  deleteTime: string | null
}

export interface DataRoleUserCreateDto {
  roleId: number
  userId: number
}

export interface DataRoleUserUpdateDto {
  roleId: number
  userId: number
}

export type DataRoleUserQueryDto = PagedQuery
