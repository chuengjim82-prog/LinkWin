import type { PagedQuery } from '@/types/Common/Api'
export interface CountryDto {
  id: number
  nameLtId: number
  displayName: string
  names: Record<string, string>
  code2: string
  code3: string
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

export interface CountryCreateDto {
  code2: string
  code3: string
  names: Record<string, string>
  sortIndex: number
  remark: string | null
}

export interface CountryUpdateDto {
  code2: string
  code3: string
  names: Record<string, string>
  sortIndex: number
  remark: string | null
}

export type CountryQueryDto = PagedQuery
