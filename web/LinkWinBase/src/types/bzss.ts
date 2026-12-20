import type { PagedQuery } from './api'

/** Bzss 传输契约：与后端 DTO 对齐；日期为 JSON 字符串，可空属性仍会出现在响应中。 */
export interface CompanyDto {
  id: number
  statusI: number
  statusS: string
  enName: string
  cnName: string
  crNumber: string
  legalMan: string
  regDate: string
  countryId: number
  cityName: string
  address: string
  phone: string
  email: string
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
  statusI: number
  statusS: string
  enName: string
  cnName: string
  crNumber: string
  legalMan: string
  regDate: string
  countryId: number
  cityName: string
  address: string
  phone: string
  email: string
  remark: string | null
}

export interface CompanyUpdateDto {
  statusI: number
  statusS: string
  enName: string
  cnName: string
  crNumber: string
  legalMan: string
  regDate: string
  countryId: number
  cityName: string
  address: string
  phone: string
  email: string
  remark: string | null
}

export type CompanyQueryDto = PagedQuery

export interface CountryDto {
  id: number
  nameLtId: number | null
  displayName: string
  names: Record<string, string>
  code2: string
  code3: string
  cnName: string
  enName: string
  currency: string
  timeZone: number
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
  currency: string
  timeZone: number
  remark: string | null
}

export interface CountryUpdateDto {
  code2: string
  code3: string
  names: Record<string, string>
  currency: string
  timeZone: number
  remark: string | null
}

export type CountryQueryDto = PagedQuery

export interface CityDto {
  id: number
  nameLtId: number | null
  displayName: string
  names: Record<string, string>
  nameEn: string
  nameLc: string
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
  nameLc: string
  countryId: number
  remark: string | null
}

export interface CityUpdateDto {
  names: Record<string, string>
  nameLc: string
  countryId: number
  remark: string | null
}

export type CityQueryDto = PagedQuery

export interface CurrencyDto {
  id: number
  nameLtId: number | null
  displayName: string
  names: Record<string, string>
  code: string
  name: string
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
