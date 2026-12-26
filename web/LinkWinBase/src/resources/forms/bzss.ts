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

export interface CompanyForm {
  code: string
  nameLc: string
  nameEn: string
  crNumber: string
  legalName: string
  countryId: IntegerInputValue
  regDate: Dayjs | null
  expDate: Dayjs | null
  isActived: boolean
  remark: string
}

export function companyToForm(row?: CompanyDto): CompanyForm {
  return {
    code: row?.code ?? '',
    nameLc: row?.nameLc ?? '',
    nameEn: row?.nameEn ?? '',
    crNumber: row?.crNumber ?? '',
    legalName: row?.legalName ?? '',
    countryId: row?.countryId ?? null,
    regDate: row?.regDate ? dayjs(row.regDate) : null,
    expDate: row?.expDate ? dayjs(row.expDate) : null,
    isActived: row?.isActived ?? true,
    remark: row?.remark ?? ''
  }
}

export function companyToCreate(values: CompanyForm): CompanyCreateDto {
  if (values.regDate && !values.regDate.isValid()) throw new FormValueError('注册日期无效')
  if (!values.expDate?.isValid()) throw new FormValueError('请填写有效期至')
  return {
    code: values.code,
    nameLc: values.nameLc,
    nameEn: values.nameEn,
    crNumber: values.crNumber,
    legalName: values.legalName,
    countryId: requiredNumber(values.countryId, '注册国家', 'int32'),
    regDate: values.regDate?.format('YYYY-MM-DD') ?? null,
    expDate: values.expDate.format('YYYY-MM-DD'),
    isActived: values.isActived,
    remark: values.remark || null
  }
}

export function companyToUpdate(values: CompanyForm): CompanyUpdateDto {
  return companyToCreate(values)
}

export interface CountryForm {
  code2: string
  code3: string
  names: Record<string, string>
  sortIndex: IntegerInputValue
  remark: string
}

export function countryToForm(row?: CountryDto): CountryForm {
  return {
    code2: row?.code2 ?? '',
    code3: row?.code3 ?? '',
    names: { ...row?.names },
    sortIndex: row?.sortIndex ?? 0,
    remark: row?.remark ?? ''
  }
}

export function countryToCreate(values: CountryForm): CountryCreateDto {
  return {
    code2: values.code2.trim(),
    code3: values.code3.trim(),
    names: values.names,
    sortIndex: requiredNumber(values.sortIndex, '排序', 'int32'),
    remark: values.remark || null
  }
}

export function countryToUpdate(values: CountryForm): CountryUpdateDto {
  return countryToCreate(values)
}

export interface CityForm {
  names: Record<string, string>
  countryId: IntegerInputValue
  remark: string
}

export function cityToForm(row?: CityDto): CityForm {
  return {
    names: { ...row?.names },
    countryId: row?.countryId ?? null,
    remark: row?.remark ?? ''
  }
}

function cityBody(values: CityForm) {
  return {
    names: values.names,
    countryId: requiredNumber(values.countryId, '国家', 'int32'),
    remark: values.remark || null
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
    code: values.code.trim(),
    names: values.names,
    symbol: values.symbol.trim(),
    remark: values.remark || null
  }
}

export function currencyToUpdate(values: CurrencyForm): CurrencyUpdateDto {
  return currencyToCreate(values)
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
