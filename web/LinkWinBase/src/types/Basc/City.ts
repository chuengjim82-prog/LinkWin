import type { PagedQuery } from '@/types/Common/Api'
export interface CityDto {
  id: number
  nameLtId: number
  displayName: string
  names: Record<string, string>
  countryId: number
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

export interface CityCreateDto {
  names: Record<string, string>
  countryId: number
  remark: string | null
}

export interface CityUpdateDto {
  names: Record<string, string>
  countryId: number
  remark: string | null
}

export type CityQueryDto = PagedQuery & { countryId?: number }
