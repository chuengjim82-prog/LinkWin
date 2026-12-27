import { apiGet, apiPost, apiPut, apiDelete } from '@/api/Common/Request'
import type { Directory, EmployeeInput, DepartmentInput } from '@/types/Auth/Organization'

const paths = { departments: '/auth/department', employees: '/auth/employee' }
export const loadDirectory = (signal: AbortSignal, page?: 'departments' | 'employees') =>
  apiGet<Directory>(page ? paths[page] : '/auth/organization', undefined, signal)

export function saveRecord(id: number, data: DepartmentInput | EmployeeInput) {
  const url = 'deptCode' in data ? paths.departments : paths.employees
  return id
    ? apiPut<number, typeof data>(url + '/' + id, data)
    : apiPost<number, typeof data>(url, data)
}
export function removeRecord(kind: 'departments' | 'employees', id: number, version: string) {
  return apiDelete<number>(paths[kind] + '/' + id + '?version=' + encodeURIComponent(version))
}
