import type { IntegerInputValue } from '../formValues'
import dayjs, { type Dayjs } from 'dayjs'
import { FormValueError, nullableNumber, requiredNumber } from '../formValues'
import type {
  CompanyDto,
  CompanyCreateDto,
  CompanyUpdateDto,
  CountryDto,
  CountryCreateDto,
  CountryUpdateDto,
  CustomerDto,
  CustomerCreateDto,
  CustomerUpdateDto,
  CurrencyDto,
  CurrencyCreateDto,
  CurrencyUpdateDto,
  ProjectDto,
  ProjectCreateDto,
  ProjectUpdateDto
} from '@/types/bzss'

/** 日期使用 Dayjs 编辑，由转换函数生成接口约定的字符串或 null。 */
export interface CompanyForm {
  statusI: IntegerInputValue
  statusS: string
  enName: string
  cnName: string
  crNumber: string
  legalMan: string
  regDate: Dayjs | null
  countryId: IntegerInputValue
  cityName: string
  address: string
  phone: string
  email: string
  remark: string
}

function companyDate(value: Dayjs | null) {
  if (!value || !value.isValid()) throw new FormValueError('请填写注册日期')
  return value.format('YYYY-MM-DDTHH:mm:ss')
}

export function companyToForm(row?: CompanyDto): CompanyForm {
  return {
    statusI: row?.statusI ?? 0,
    statusS: row?.statusS ?? '',
    enName: row?.enName ?? '',
    cnName: row?.cnName ?? '',
    crNumber: row?.crNumber ?? '',
    legalMan: row?.legalMan ?? '',
    regDate: row?.regDate ? dayjs(row.regDate) : null,
    countryId: row?.countryId ?? null,
    cityName: row?.cityName ?? '',
    address: row?.address ?? '',
    phone: row?.phone ?? '',
    email: row?.email ?? '',
    remark: row?.remark ?? ''
  }
}

export function companyToCreate(values: CompanyForm): CompanyCreateDto {
  return {
    statusI: requiredNumber(values.statusI, '状态', 'int32'),
    statusS: values.statusS,
    enName: values.enName,
    cnName: values.cnName,
    crNumber: values.crNumber,
    legalMan: values.legalMan,
    regDate: companyDate(values.regDate),
    countryId: requiredNumber(values.countryId, '国家'),
    cityName: values.cityName,
    address: values.address,
    phone: values.phone,
    email: values.email,
    remark: values.remark
  }
}

export function companyToUpdate(values: CompanyForm): CompanyUpdateDto {
  return {
    statusI: requiredNumber(values.statusI, '状态', 'int32'),
    statusS: values.statusS,
    enName: values.enName,
    cnName: values.cnName,
    crNumber: values.crNumber,
    legalMan: values.legalMan,
    regDate: companyDate(values.regDate),
    countryId: requiredNumber(values.countryId, '国家'),
    cityName: values.cityName,
    address: values.address,
    phone: values.phone,
    email: values.email,
    remark: values.remark
  }
}

export interface CountryForm {
  code2: string
  code3: string
  cnName: string
  enName: string
  currency: string
  timeZone: IntegerInputValue
  remark: string
}

export function countryToForm(row?: CountryDto): CountryForm {
  return {
    code2: row?.code2 ?? '',
    code3: row?.code3 ?? '',
    cnName: row?.cnName ?? '',
    enName: row?.enName ?? '',
    currency: row?.currency ?? '',
    timeZone: row?.timeZone ?? 0,
    remark: row?.remark ?? ''
  }
}

export function countryToCreate(values: CountryForm): CountryCreateDto {
  return {
    code2: values.code2,
    code3: values.code3,
    cnName: values.cnName,
    enName: values.enName,
    currency: values.currency,
    timeZone: requiredNumber(values.timeZone, '时区', 'int32'),
    remark: values.remark
  }
}

export function countryToUpdate(values: CountryForm): CountryUpdateDto {
  return {
    code2: values.code2,
    code3: values.code3,
    cnName: values.cnName,
    enName: values.enName,
    currency: values.currency,
    timeZone: requiredNumber(values.timeZone, '时区', 'int32'),
    remark: values.remark
  }
}

export interface CustomerForm {
  code: string
  nameEn: string
  nameCn: string
  countryId: IntegerInputValue
  cityName: string
  contact: string
  phone: string
  email: string
  address: string
  saleManId: IntegerInputValue
  mercherId: IntegerInputValue
  remark: string
  isActived: boolean
}

export function customerToForm(row?: CustomerDto): CustomerForm {
  return {
    code: row?.code ?? '',
    nameEn: row?.nameEn ?? '',
    nameCn: row?.nameCn ?? '',
    countryId: row?.countryId ?? null,
    cityName: row?.cityName ?? '',
    contact: row?.contact ?? '',
    phone: row?.phone ?? '',
    email: row?.email ?? '',
    address: row?.address ?? '',
    saleManId: row?.saleManId ?? null,
    mercherId: row?.mercherId ?? null,
    remark: row?.remark ?? '',
    isActived: row?.isActived ?? false
  }
}

function customerBody(values: CustomerForm) {
  return {
    code: values.code,
    nameEn: values.nameEn,
    nameCn: values.nameCn,
    countryId: requiredNumber(values.countryId, '国家'),
    cityName: values.cityName,
    contact: values.contact,
    phone: values.phone,
    email: values.email,
    address: values.address,
    saleManId: nullableNumber(values.saleManId, '业务员'),
    mercherId: nullableNumber(values.mercherId, '跟单员'),
    remark: values.remark,
    isActived: values.isActived
  }
}

export function customerToCreate(values: CustomerForm): CustomerCreateDto {
  return customerBody(values)
}

export function customerToUpdate(values: CustomerForm): CustomerUpdateDto {
  return customerBody(values)
}

export interface CurrencyForm {
  code: string
  name: string
  symbol: string
  remark: string
}

export function currencyToForm(row?: CurrencyDto): CurrencyForm {
  return {
    code: row?.code ?? '',
    name: row?.name ?? '',
    symbol: row?.symbol ?? '',
    remark: row?.remark ?? ''
  }
}

export function currencyToCreate(values: CurrencyForm): CurrencyCreateDto {
  return {
    code: values.code,
    name: values.name,
    symbol: values.symbol,
    remark: values.remark
  }
}

export function currencyToUpdate(values: CurrencyForm): CurrencyUpdateDto {
  return {
    code: values.code,
    name: values.name,
    symbol: values.symbol,
    remark: values.remark
  }
}

export interface ProjectForm {
  projCode: string
  projName: string
  remark: string
}

export function projectToForm(row?: ProjectDto): ProjectForm {
  return {
    projCode: row?.projCode ?? '',
    projName: row?.projName ?? '',
    remark: row?.remark ?? ''
  }
}

export function projectToCreate(values: ProjectForm): ProjectCreateDto {
  return {
    projCode: values.projCode,
    projName: values.projName,
    remark: values.remark
  }
}

export function projectToUpdate(values: ProjectForm): ProjectUpdateDto {
  return {
    projCode: values.projCode,
    projName: values.projName,
    remark: values.remark
  }
}
