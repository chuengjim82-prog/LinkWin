import type { CountryDto, CountryCreateDto, CountryUpdateDto } from '@/types/Basc/Country'
import { type IntegerInputValue, requiredNumber } from '@/resources/formValues'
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
