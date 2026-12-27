import { createCrudApi } from '@/api/Common/Crud'
import type {
  DepartmentDto,
  DepartmentCreateDto,
  DepartmentUpdateDto,
  DepartmentQueryDto
} from '@/types/Auth/Department'
export const departmentApi = createCrudApi<
  DepartmentDto,
  DepartmentCreateDto,
  DepartmentUpdateDto,
  DepartmentQueryDto
>('/unit/departments')
