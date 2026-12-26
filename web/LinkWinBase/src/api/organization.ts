import { apiGet, apiPost, apiPut, apiDelete } from './request'
import type { Directory, EmployeeInput, DepartmentInput } from '@/types/organization'

const root = '/auth/organization'
export const loadDirectory = (signal: AbortSignal, page?: 'departments' | 'employees') =>
  apiGet<Directory>(page ? root + '/' + page : root, undefined, signal)

export function saveRecord(id: number, data: DepartmentInput | EmployeeInput) {
  const url = root + ('deptCode' in data ? '/departments' : '/employees')
  return id
    ? apiPut<number, typeof data>(url + '/' + id, data)
    : apiPost<number, typeof data>(url, data)
}
export function removeRecord(kind: 'departments' | 'employees', id: number, version: string) {
  return apiDelete<number>(root + '/' + kind + '/' + id + '?version=' + encodeURIComponent(version))
}
