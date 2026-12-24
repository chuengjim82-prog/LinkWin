import { employeeColumns as base } from '../EmployeePage/DesktopTable'
import type { Directory } from '@/types/organization'
import { empTypes } from './model'
export function employeeColumns(data: Directory, scope: Set<number> | null) {
  const columns = base(data, scope)
  columns.splice(3, 0, {
    key: 'type',
    title: '任职类型',
    width: 130,
    render: (e) =>
      e.assignments
        .filter((a) => a.effective && scope?.has(a.deptId))
        .map((a) => empTypes[a.empType - 1])
        .join('、')
  })
  return columns
}
