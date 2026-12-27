import type { PagedQuery } from '@/types/Common/Api'
export interface CrudInfoDto {
  id: number
  appsId: number
  parentId: number
  dataInfoId: number
  nameLtId: number
  displayName: string
  crudName: string
  names: Record<string, string>
  crudCode: string
  crudType: number
  sortIndex: number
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

export interface CrudInfoCreateDto {
  dataInfoId: number | null
  appsId: number
  parentId: number
  names: Record<string, string>
  crudCode: string
  crudType: number
  sortIndex: number
  remark: string | null
}

export interface CrudInfoUpdateDto {
  dataInfoId: number | null
  appsId: number
  parentId: number
  names: Record<string, string>
  crudCode: string
  crudType: number
  sortIndex: number
  remark: string | null
}

export interface CrudInfoQueryDto extends PagedQuery {
  all?: boolean
}
