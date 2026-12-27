import { createCrudApi, withAll } from '@/api/Common/Crud'
import type {
  DataRoleDto,
  DataRoleCreateDto,
  DataRoleUpdateDto,
  DataRoleQueryDto
} from '@/types/Auth/DataRole'
export const dataRoleApi = withAll(
  createCrudApi<DataRoleDto, DataRoleCreateDto, DataRoleUpdateDto, DataRoleQueryDto>(
    '/auth/data-role'
  ),
  { all: true }
)
