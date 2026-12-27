import type { PagedQuery } from '@/types/Common/Api'
export interface DataInfoDto {
  id: number
  appsId: number
  parentId: number
  isSystem: boolean
  nameLtId: number
  displayName: string
  names: Record<string, string>
  dataCode: string
  dataType: number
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

export interface DataInfoCreateDto {
  appsId: number
  parentId: number
  names: Record<string, string>
  dataCode: string
  dataType: number
  sortIndex: number
  remark: string | null
}

export interface DataInfoUpdateDto {
  appsId: number
  parentId: number
  names: Record<string, string>
  dataCode: string
  dataType: number
  sortIndex: number
  remark: string | null
}

export interface DataInfoQueryDto extends PagedQuery {
  all?: boolean
}
