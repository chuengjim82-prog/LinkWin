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
  cnName: string
  enName: string
  currency: string
  timeZone: number
  remark: string | null
}

export interface CountryUpdateDto {
  code2: string
  code3: string
  cnName: string
  enName: string
  currency: string
  timeZone: number
  remark: string | null
}

export type CountryQueryDto = PagedQuery

export interface CityDto {
  id: number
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
  nameEn: string
  nameLc: string
  countryId: number
  remark: string | null
}

export interface CityUpdateDto {
  nameEn: string
  nameLc: string
  countryId: number
  remark: string | null
}

export type CityQueryDto = PagedQuery

export interface ServKindDto {
  id: number
  code: string
  nameEn: string
  nameCn: string
  sortIndex: number
  remark: string | null
  isActived: boolean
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

export interface ServKindCreateDto {
  code: string
  nameEn: string
  nameCn: string
  sortIndex: number
  remark: string | null
  isActived: boolean
}

export interface ServKindUpdateDto {
  code: string
  nameEn: string
  nameCn: string
  sortIndex: number
  remark: string | null
  isActived: boolean
}

export type ServKindQueryDto = PagedQuery

export interface ServTypeDto {
  id: number
  kindId: number
  code: string
  nameEn: string
  nameCn: string
  sortIndex: number
  isSale: boolean
  isBuy: boolean
  remark: string | null
  isActived: boolean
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

export interface ServTypeCreateDto {
  kindId: number
  code: string
  nameEn: string
  nameCn: string
  sortIndex: number
  isSale: boolean
  isBuy: boolean
  remark: string | null
  isActived: boolean
}

export interface ServTypeUpdateDto {
  kindId: number
  code: string
  nameEn: string
  nameCn: string
  sortIndex: number
  isSale: boolean
  isBuy: boolean
  remark: string | null
  isActived: boolean
}

export interface ServTypeQueryDto extends PagedQuery {
  kindId?: number | null
}

export interface ServAttnDto {
  id: number
  servTypeId: number
  fileNameEn: string
  fileNameCn: string
  attnType: string
  fileType: string
  sortIndex: number
  dirtType: number
  neAudit: boolean
  neExtract: boolean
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

export interface ServAttnCreateDto {
  servTypeId: number
  fileNameEn: string
  fileNameCn: string
  attnType: string
  fileType: string
  sortIndex: number
  dirtType: number
  neAudit: boolean
  neExtract: boolean
  remark: string | null
}

export interface ServAttnUpdateDto {
  servTypeId: number
  fileNameEn: string
  fileNameCn: string
  attnType: string
  fileType: string
  sortIndex: number
  dirtType: number
  neAudit: boolean
  neExtract: boolean
  remark: string | null
}

export interface ServAttnQueryDto extends PagedQuery {
  servTypeId?: number | null
}

export interface ServCostDto {
  id: number
  servTypeId: number
  feeItemId: number
  sortIndex: number
  payType: number
  isNecessary: boolean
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

export interface ServCostCreateDto {
  servTypeId: number
  feeItemId: number
  sortIndex: number
  payType: number
  isNecessary: boolean
  remark: string | null
}

export interface ServCostUpdateDto {
  servTypeId: number
  feeItemId: number
  sortIndex: number
  payType: number
  isNecessary: boolean
  remark: string | null
}

export interface ServCostQueryDto extends PagedQuery {
  servTypeId?: number | null
}

export interface FeeItemDto {
  id: number
  nameEn: string
  nameCn: string
  itemUnit: string
  suppType: string | null
  isReimb: boolean
  isSale: boolean
  isBuy: boolean
  remark: string | null
  isActived: boolean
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

export interface FeeItemCreateDto {
  nameEn: string
  nameCn: string
  itemUnit: string
  suppType: string | null
  isReimb: boolean
  isSale: boolean
  isBuy: boolean
  remark: string | null
  isActived: boolean
}

export interface FeeItemUpdateDto {
  nameEn: string
  nameCn: string
  itemUnit: string
  suppType: string | null
  isReimb: boolean
  isSale: boolean
  isBuy: boolean
  remark: string | null
  isActived: boolean
}

export type FeeItemQueryDto = PagedQuery

export interface ServTypeViewDto {
  id: number
  kindId: number
  code: string
  nameEn: string
  nameCn: string
  sortIndex: number
  isSale: boolean
  isBuy: boolean
  remark: string | null
  isActived: boolean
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
  servKindCode: string
  servKindNameEn: string
  servKindNameCn: string
  servKindIndex: number
}

export type ServTypeViewQueryDto = PagedQuery

export interface CustomerDto {
  id: number
  code: string
  nameEn: string
  nameCn: string
  countryId: number
  cityName: string | null
  contact: string | null
  phone: string | null
  email: string | null
  address: string | null
  saleManId: number | null
  mercherId: number | null
  remark: string | null
  isActived: boolean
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

export interface CustomerCreateDto {
  code: string
  nameEn: string
  nameCn: string
  countryId: number
  cityName: string | null
  contact: string | null
  phone: string | null
  email: string | null
  address: string | null
  saleManId: number | null
  mercherId: number | null
  remark: string | null
  isActived: boolean
}

export interface CustomerUpdateDto {
  code: string
  nameEn: string
  nameCn: string
  countryId: number
  cityName: string | null
  contact: string | null
  phone: string | null
  email: string | null
  address: string | null
  saleManId: number | null
  mercherId: number | null
  remark: string | null
  isActived: boolean
}

export type CustomerQueryDto = PagedQuery

export interface CsReceiverDto {
  id: number
  customerId: number
  countryId: number
  contact: string
  phone: string
  address: string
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

export interface CsReceiverCreateDto {
  customerId: number
  countryId: number
  contact: string
  phone: string
  address: string
  isActived: boolean
  remark: string | null
}

export interface CsReceiverUpdateDto {
  customerId: number
  countryId: number
  contact: string
  phone: string
  address: string
  isActived: boolean
  remark: string | null
}

export type CsReceiverQueryDto = PagedQuery

export interface SupplierDto {
  id: number
  code: string
  nameEn: string
  nameCn: string
  nameLc: string
  countryId: number
  suppType: string
  contact: string | null
  phone: string | null
  webUrl: string | null
  address: string | null
  remark: string | null
  isActived: boolean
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

export interface SupplierCreateDto {
  code: string
  nameEn: string
  nameCn: string
  nameLc: string
  countryId: number
  suppType: string
  contact: string | null
  phone: string | null
  webUrl: string | null
  address: string | null
  remark: string | null
  isActived: boolean
}

export interface SupplierUpdateDto {
  code: string
  nameEn: string
  nameCn: string
  nameLc: string
  countryId: number
  suppType: string
  contact: string | null
  phone: string | null
  webUrl: string | null
  address: string | null
  remark: string | null
  isActived: boolean
}

export type SupplierQueryDto = PagedQuery

export interface CurrencyDto {
  id: number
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
  name: string
  symbol: string
  remark: string | null
}

export interface CurrencyUpdateDto {
  code: string
  name: string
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
