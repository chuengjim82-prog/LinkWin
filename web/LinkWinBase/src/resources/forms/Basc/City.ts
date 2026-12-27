import type { CityDto, CityCreateDto, CityUpdateDto } from '@/types/Basc/City'
import { type IntegerInputValue, requiredNumber } from '@/resources/formValues'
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
