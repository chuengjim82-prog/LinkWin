import { createCrudApi, withAll } from '@/api/Common/Crud'
import type {
  CrudInfoDto,
  CrudInfoCreateDto,
  CrudInfoUpdateDto,
  CrudInfoQueryDto
} from '@/types/Auth/CrudInfo'
export const crudInfoApi = withAll(
  createCrudApi<CrudInfoDto, CrudInfoCreateDto, CrudInfoUpdateDto, CrudInfoQueryDto>(
    '/auth/crud-info'
  ),
  { all: true }
)
