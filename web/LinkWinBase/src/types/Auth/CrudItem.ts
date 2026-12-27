import type { PagedQuery } from '@/types/Common/Api'
export interface CrudItemDto {
  id: number
  crudInfoId: number
  action: string
  parentId: number
  method: string
  apiPath: string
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

export interface CrudItemCreateDto {
  crudInfoId: number
  action: string
  parentId: number
  method: string
  apiPath: string
  remark: string | null
}

export interface CrudItemUpdateDto {
  crudInfoId: number
  action: string
  parentId: number
  method: string
  apiPath: string
  remark: string | null
}

export interface CrudItemQueryDto extends PagedQuery {
  all?: boolean
}
