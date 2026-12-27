import { createCrudApi } from '@/api/Common/Crud'
import type {
  CountryDto,
  CountryCreateDto,
  CountryUpdateDto,
  CountryQueryDto
} from '@/types/Basc/Country'
export const countryApi = createCrudApi<
  CountryDto,
  CountryCreateDto,
  CountryUpdateDto,
  CountryQueryDto
>('/basc/country')
