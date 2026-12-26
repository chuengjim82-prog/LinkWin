import type { PagedQuery } from './api'

/** Bzss 传输契约：与后端 DTO 对齐；日期为 JSON 字符串，可空属性仍会出现在响应中。 */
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
