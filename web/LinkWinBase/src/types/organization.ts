export type Option = { value: number; label: string }
export type Department = {
  id: number
  version: string
  parentId: number
  directorId: number
  deptCode: string
  deptType: number
  names: Record<string, string>
  displayName: string
  sortIndex: number
  isActived: boolean
  remark: string | null
}
export type Assignment = {
  id: number
  deptId: number
  empType: number
  isPrimary: boolean
  isActived: boolean
  begDate: string | null
  endDate: string | null
  sortIndex: number
  remark: string | null
  effective: boolean
}
export type Employee = {
  id: number
  version: string
  empCode: string
  empName: string
  nameEn: string
  phone: string
  email: string
  entryDate: string | null
  leaveDate: string | null
  empStatus: number
  authUserId: number
  companyId: number
  remark: string | null
  assignments: Assignment[]
}
export type Directory = {
  departments: Department[]
  employees: Employee[]
  users: Option[]
  companies: Option[]
}
export type DepartmentInput = Omit<Department, 'displayName' | 'id' | 'version'> & {
  version?: string
}
export type EmployeeInput = Omit<Employee, 'id' | 'version' | 'assignments'> & {
  version?: string
  disableAccount?: boolean
  assignments: Omit<Assignment, 'effective'>[]
}
