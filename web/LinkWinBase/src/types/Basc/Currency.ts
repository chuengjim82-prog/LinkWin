import type { PagedQuery } from '@/types/Common/Api'
export interface CurrencyDto {
  id: number
  nameLtId: number
  displayName: string
  names: Record<string, string>
  code: string
  symbol: string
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

export interface CurrencyCreateDto {
  code: string
  names: Record<string, string>
  symbol: string
  remark: string | null
}

export interface CurrencyUpdateDto {
  code: string
  names: Record<string, string>
  symbol: string
  remark: string | null
}

export type CurrencyQueryDto = PagedQuery
