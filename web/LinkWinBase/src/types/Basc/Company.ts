import type { PagedQuery } from '@/types/Common/Api'
export interface CompanyDto {
  id: number
  code: string
  nameLc: string
  nameEn: string
  crNumber: string
  legalName: string
  countryId: number
  regDate: string | null
  expDate: string
  isActived: boolean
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

export interface CompanyCreateDto {
  code: string
  nameLc: string
  nameEn: string
  crNumber: string
  legalName: string
  countryId: number
  regDate: string | null
  expDate: string
  isActived: boolean
  remark: string | null
}

export interface CompanyUpdateDto {
  code: string
  nameLc: string
  nameEn: string
  crNumber: string
  legalName: string
  countryId: number
  regDate: string | null
  expDate: string
  isActived: boolean
  remark: string | null
}

export type CompanyQueryDto = PagedQuery
