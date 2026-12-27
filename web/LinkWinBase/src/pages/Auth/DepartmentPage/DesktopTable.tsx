import { employeeColumns as base } from '../EmployeePage/DesktopTable'
import type { Directory } from '@/types/organization'
import { empTypes, type OrgText } from './model'
export function employeeColumns(data: Directory, scope: Set<number> | null, text: OrgText) {
  const columns = base(data, scope, text)
  columns.splice(3, 0, {
    key: 'type',
    title: text('Employee.Type'),
    width: 130,
    render: (e) =>
      e.assignments
        .filter((a) => a.effective && scope?.has(a.deptId))
        .map((a) => empTypes(text)[a.empType - 1])
        .join('、')
  })
  return columns
}
