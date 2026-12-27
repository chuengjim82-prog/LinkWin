import { createCrudApi } from '@/api/Common/Crud'
import type {
  CompanyDto,
  CompanyCreateDto,
  CompanyUpdateDto,
  CompanyQueryDto
} from '@/types/Basc/Company'
export const companyApi = createCrudApi<
  CompanyDto,
  CompanyCreateDto,
  CompanyUpdateDto,
  CompanyQueryDto
>('/basc/company')
