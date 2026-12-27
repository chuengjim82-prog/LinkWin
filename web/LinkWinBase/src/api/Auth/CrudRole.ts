import { createCrudApi, withAll } from '@/api/Common/Crud'
import type {
  CrudRoleDto,
  CrudRoleCreateDto,
  CrudRoleUpdateDto,
  CrudRoleQueryDto
} from '@/types/Auth/CrudRole'
export const crudRoleApi = withAll(
  createCrudApi<CrudRoleDto, CrudRoleCreateDto, CrudRoleUpdateDto, CrudRoleQueryDto>(
    '/auth/crud-role'
  ),
  { all: true }
)
