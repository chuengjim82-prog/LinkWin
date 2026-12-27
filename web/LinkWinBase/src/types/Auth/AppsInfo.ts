import type { PagedQuery } from '@/types/Common/Api'
export interface AppsInfoDto {
  id: number
  appsCode: string | null
  nameLtId: number
  displayName: string
  names: Record<string, string>
  appsName: string | null
  appKey: string
  appSecret: string
  webUrl: string | null
  sortIndex: number | null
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

export interface AppsInfoCreateDto {
  appsCode: string | null
  names: Record<string, string>
  appKey: string
  appSecret: string
  webUrl: string | null
  sortIndex: number | null
  remark: string | null
}

export interface AppsInfoUpdateDto {
  appsCode: string | null
  names: Record<string, string>
  appKey: string
  appSecret: string
  webUrl: string | null
  sortIndex: number | null
  remark: string | null
}

export type AppsInfoQueryDto = PagedQuery
