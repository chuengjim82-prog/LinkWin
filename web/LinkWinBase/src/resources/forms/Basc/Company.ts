import { getLanguage } from '@shared/i18n/languageStore'
import type { CompanyDto, CompanyCreateDto, CompanyUpdateDto } from '@/types/Basc/Company'
import { type IntegerInputValue, FormValueError, requiredNumber } from '@/resources/formValues'
import dayjs, { type Dayjs } from 'dayjs'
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
  if (values.regDate && !values.regDate.isValid())
    throw new FormValueError(getLanguage().ui('Form.InvalidRegistration'))
  if (!values.expDate?.isValid()) throw new FormValueError(getLanguage().ui('Form.ExpiryRequired'))
  return {
    code: values.code,
    nameLc: values.nameLc,
    nameEn: values.nameEn,
    crNumber: values.crNumber,
    legalName: values.legalName,
    countryId: requiredNumber(
      values.countryId,
      getLanguage().reference.text('Company.countryId'),
      'int32'
    ),
    regDate: values.regDate?.format('YYYY-MM-DD') ?? null,
    expDate: values.expDate.format('YYYY-MM-DD'),
    isActived: values.isActived,
    remark: values.remark || null
  }
}

export function companyToUpdate(values: CompanyForm): CompanyUpdateDto {
  return companyToCreate(values)
}
