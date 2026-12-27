import type { PagedQuery } from '@/types/Common/Api'
export interface ProjectDto {
  id: number
  projCode: string | null
  projName: string | null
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

export interface ProjectCreateDto {
  projCode: string | null
  projName: string | null
  remark: string | null
}

export interface ProjectUpdateDto {
  projCode: string | null
  projName: string | null
  remark: string | null
}

export type ProjectQueryDto = PagedQuery
