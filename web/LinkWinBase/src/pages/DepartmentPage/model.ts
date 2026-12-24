import type {
  Department,
  Assignment,
  Employee,
  EmployeeInput,
  DepartmentInput
} from '@/types/organization'
export type Target =
  | { kind: 'department'; row?: Department; parent: number }
  | { kind: 'employee'; row?: Employee; addTo: number }
export const levels = ['集团', '区域', '公司', '分公司', '办事处', '事业部', '部门', '小组']
export const statuses = ['在职', '停职', '离职', '待入职']
export const empTypes = ['正式任职', '兼职', '临时借调']
export const options = (values: string[]) => values.map((label, i) => ({ label, value: i + 1 }))
export function descendants(rows: Department[], id: number) {
  const found = new Set([id])
  const queue = [id]
  const children = new Map<number, number[]>()
  for (const row of rows)
    children.set(row.parentId, [...(children.get(row.parentId) ?? []), row.id])
  for (const parent of queue)
    for (const child of children.get(parent) ?? [])
      if (!found.has(child)) {
        found.add(child)
        queue.push(child)
      }
  return found
}
export function assignment(deptId: number, isPrimary: boolean) {
  return {
    deptId,
    empType: 1,
    isPrimary,
    isActived: true,
    id: 0,
    sortIndex: 0,
    begDate: null,
    endDate: null,
    remark: null
  }
}
const date = (v: string | null) => v?.slice(0, 10) || null
export function employeeForm(row: Employee | undefined, addTo: number): EmployeeInput {
  const assignments: EmployeeInput['assignments'] = (row?.assignments ?? []).map(
    (a: Assignment) => ({
      id: a.id,
      deptId: a.deptId,
      empType: a.empType,
      isPrimary: a.isPrimary,
      isActived: a.isActived,
      sortIndex: a.sortIndex,
      remark: a.remark,
      begDate: date(a.begDate),
      endDate: date(a.endDate)
    })
  )
  if (addTo)
    assignments.push(assignment(addTo, !assignments.some((a) => a.isPrimary && a.isActived)))
  return {
    empCode: row?.empCode ?? '',
    empName: row?.empName ?? '',
    nameEn: row?.nameEn ?? '',
    phone: row?.phone ?? '',
    email: row?.email ?? '',
    authUserId: row?.authUserId ?? 0,
    empStatus: row?.empStatus ?? 1,
    entryDate: date(row?.entryDate ?? null),
    leaveDate: date(row?.leaveDate ?? null),
    remark: row?.remark ?? null,
    assignments
  }
}
export function employeePayload(value: EmployeeInput, row?: Employee): EmployeeInput {
  return {
    ...value,
    ...(row ? { version: row.version } : {}),
    authUserId: value.authUserId ?? 0,
    entryDate: date(value.entryDate),
    leaveDate: date(value.leaveDate),
    assignments: value.assignments.map((a) => ({
      ...a,
      begDate: date(a.begDate),
      endDate: date(a.endDate)
    }))
  }
}
export function departmentPayload(value: DepartmentInput, row?: Department): DepartmentInput {
  return {
    ...value,
    ...(row ? { version: row.version } : {}),
    parentId: value.parentId ?? 0,
    companyId: value.companyId || null,
    directorId: value.directorId ?? 0,
    names: { ...row?.names, ...value.names }
  }
}
