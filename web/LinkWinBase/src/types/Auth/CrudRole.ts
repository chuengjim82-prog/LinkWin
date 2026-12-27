import type { PagedQuery } from '@/types/Common/Api'
export interface CrudRoleDto {
  id: number
  appsId: number
  parentId: number
  roleCode: string | null
  roleName: string
  displayName: string
  nameLtId: number
  names: Record<string, string>
  isActived: boolean
  sortIndex: number
  isSystem: boolean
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

export interface CrudRoleCreateDto {
  appsId: number
  parentId: number
  roleCode: string | null
  names: Record<string, string>
  isActived: boolean
  sortIndex: number
  isSystem: boolean
  remark: string | null
}

export interface CrudRoleUpdateDto {
  appsId: number
  parentId: number
  roleCode: string | null
  names: Record<string, string>
  isActived: boolean
  sortIndex: number
  isSystem: boolean
  remark: string | null
}

export interface CrudRoleQueryDto extends PagedQuery {
  all?: boolean
}
