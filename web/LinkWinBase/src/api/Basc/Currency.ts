import { createCrudApi } from '@/api/Common/Crud'
import type {
  CurrencyDto,
  CurrencyCreateDto,
  CurrencyUpdateDto,
  CurrencyQueryDto
} from '@/types/Basc/Currency'
export const currencyApi = createCrudApi<
  CurrencyDto,
  CurrencyCreateDto,
  CurrencyUpdateDto,
  CurrencyQueryDto
>('/basc/currency')
