import { createCrudApi, withAll } from '@/api/Common/Crud'
import type {
  CrudItemDto,
  CrudItemCreateDto,
  CrudItemUpdateDto,
  CrudItemQueryDto
} from '@/types/Auth/CrudItem'
export const crudItemApi = withAll(
  createCrudApi<CrudItemDto, CrudItemCreateDto, CrudItemUpdateDto, CrudItemQueryDto>(
    '/auth/crud-item'
  ),
  { all: true }
)
