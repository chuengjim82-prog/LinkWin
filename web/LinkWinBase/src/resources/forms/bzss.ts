import type { IntegerInputValue } from '../formValues'
import dayjs, { type Dayjs } from 'dayjs'
import { FormValueError, requiredNumber } from '../formValues'
import type {
  CompanyDto,
  CompanyCreateDto,
  CompanyUpdateDto,
  CountryDto,
  CountryCreateDto,
  CountryUpdateDto,
  CityDto,
  CityCreateDto,
  CityUpdateDto,
  CurrencyDto,
  CurrencyCreateDto,
  CurrencyUpdateDto,
  ProjectDto,
  ProjectCreateDto,
  ProjectUpdateDto
} from '@/types/bzss'

/** 日期使用 Dayjs 编辑，由转换函数生成接口要求的非空日期字符串。 */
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
  names: Record<string, string>
  currency: string
  timeZone: IntegerInputValue
  remark: string
}

export function countryToForm(row?: CountryDto): CountryForm {
  return {
    code2: row?.code2 ?? '',
    code3: row?.code3 ?? '',
    names: { ...row?.names },
    currency: row?.currency ?? '',
    timeZone: row?.timeZone ?? 0,
    remark: row?.remark ?? ''
  }
}

export function countryToCreate(values: CountryForm): CountryCreateDto {
  return {
    code2: values.code2,
    code3: values.code3,
    names: values.names,
    currency: values.currency,
    timeZone: requiredNumber(values.timeZone, '时区', 'int32'),
    remark: values.remark
  }
}

export function countryToUpdate(values: CountryForm): CountryUpdateDto {
  return {
    code2: values.code2,
    code3: values.code3,
    names: values.names,
    currency: values.currency,
    timeZone: requiredNumber(values.timeZone, '时区', 'int32'),
    remark: values.remark
  }
}

export interface CityForm {
  names: Record<string, string>
  nameLc: string
  countryId: IntegerInputValue
  remark: string
}

export function cityToForm(row?: CityDto): CityForm {
  return {
    names: { ...row?.names },
    nameLc: row?.nameLc ?? '',
    countryId: row?.countryId ?? null,
    remark: row?.remark ?? ''
  }
}

function cityBody(values: CityForm) {
  return {
    names: values.names,
    nameLc: values.nameLc ?? '',
    countryId: requiredNumber(values.countryId, '国家'),
    remark: values.remark
  }
}

export function cityToCreate(values: CityForm): CityCreateDto {
  return cityBody(values)
}

export function cityToUpdate(values: CityForm): CityUpdateDto {
  return cityBody(values)
}

export interface CurrencyForm {
  code: string
  names: Record<string, string>
  symbol: string
  remark: string
}

export function currencyToForm(row?: CurrencyDto): CurrencyForm {
  return {
    code: row?.code ?? '',
    names: { ...row?.names },
    symbol: row?.symbol ?? '',
    remark: row?.remark ?? ''
  }
}

export function currencyToCreate(values: CurrencyForm): CurrencyCreateDto {
  return {
    code: values.code,
    names: values.names,
    symbol: values.symbol,
    remark: values.remark
  }
}

export function currencyToUpdate(values: CurrencyForm): CurrencyUpdateDto {
  return {
    code: values.code,
    names: values.names,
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
