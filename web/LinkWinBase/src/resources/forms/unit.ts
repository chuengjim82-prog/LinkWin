import { getLanguage } from '@shared/i18n/languageStore'
import type { IntegerInputValue } from '../formValues'
import { nullableNumber } from '../formValues'
import type {
  DepartmentDto,
  DepartmentCreateDto,
  DepartmentUpdateDto
} from '@/types/Auth/Department'
import type { EmployeeDto, EmployeeCreateDto, EmployeeUpdateDto } from '@/types/Auth/Employee'

export interface DepartmentForm {
  deptName: string
  empCount: IntegerInputValue
  directorId: IntegerInputValue
  remark: string
}

export function departmentToForm(row?: DepartmentDto): DepartmentForm {
  return {
    deptName: row?.deptName ?? '',
    empCount: row?.empCount ?? null,
    directorId: row?.directorId ?? null,
    remark: row?.remark ?? ''
  }
}

export function departmentToCreate(values: DepartmentForm): DepartmentCreateDto {
  return {
    deptName: values.deptName,
    empCount: nullableNumber(values.empCount, getLanguage().ui('Form.StaffCount'), 'int32'),
    directorId: nullableNumber(values.directorId, getLanguage().ui('Form.Head')),
    remark: values.remark
  }
}

export function departmentToUpdate(values: DepartmentForm): DepartmentUpdateDto {
  return {
    deptName: values.deptName,
    empCount: nullableNumber(values.empCount, getLanguage().ui('Form.StaffCount'), 'int32'),
    directorId: nullableNumber(values.directorId, getLanguage().ui('Form.Head')),
    remark: values.remark
  }
}

export interface EmployeeForm {
  departmentId: number | null
  userId: number | null
  remark: string
}

export function employeeToForm(row?: EmployeeDto): EmployeeForm {
  return {
    departmentId: row?.departmentId ?? null,
    userId: row?.userId ?? null,
    remark: row?.remark ?? ''
  }
}

export function employeeToCreate(values: EmployeeForm): EmployeeCreateDto {
  return {
    departmentId: nullableNumber(
      values.departmentId,
      getLanguage().reference.text('Department.Unit')
    ),
    userId: nullableNumber(values.userId, getLanguage().ui('Form.User')),
    remark: values.remark
  }
}

export function employeeToUpdate(values: EmployeeForm): EmployeeUpdateDto {
  return {
    departmentId: nullableNumber(
      values.departmentId,
      getLanguage().reference.text('Department.Unit')
    ),
    userId: nullableNumber(values.userId, getLanguage().ui('Form.User')),
    remark: values.remark
  }
}
