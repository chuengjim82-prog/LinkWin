import { createCrudApi } from '@/api/Common/Crud'
import type {
  EmployeeDto,
  EmployeeCreateDto,
  EmployeeUpdateDto,
  EmployeeQueryDto
} from '@/types/Auth/Employee'
export const employeeApi = createCrudApi<
  EmployeeDto,
  EmployeeCreateDto,
  EmployeeUpdateDto,
  EmployeeQueryDto
>('/unit/employees')
