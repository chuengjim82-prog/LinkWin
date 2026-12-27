import { createCrudApi } from '@/api/Common/Crud'
import type { CityDto, CityCreateDto, CityUpdateDto, CityQueryDto } from '@/types/Basc/City'
export const cityApi = createCrudApi<CityDto, CityCreateDto, CityUpdateDto, CityQueryDto>(
  '/basc/city'
)
