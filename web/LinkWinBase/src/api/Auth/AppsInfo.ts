import { createCrudApi } from '@/api/Common/Crud'
import type {
  AppsInfoDto,
  AppsInfoCreateDto,
  AppsInfoUpdateDto,
  AppsInfoQueryDto
} from '@/types/Auth/AppsInfo'
export const appsInfoApi = createCrudApi<
  AppsInfoDto,
  AppsInfoCreateDto,
  AppsInfoUpdateDto,
  AppsInfoQueryDto
>('/auth/apps-info')
