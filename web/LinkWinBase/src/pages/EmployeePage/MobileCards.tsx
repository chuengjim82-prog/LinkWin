import type { Directory, Employee } from '@/types/organization'
import { statuses } from '../DepartmentPage/model'
export function mobileCard(e: Employee, actions: React.ReactNode, data: Directory) {
  const main = e.assignments.find((a) => a.effective && a.isPrimary)
  return (
    <>
      <header>
        <strong>{e.empName}</strong>
        <small>{e.empCode}</small>
      </header>
      <div>
        {data.departments.find((d) => d.id === main?.deptId)?.displayName ?? '未设置主部门'} ·{' '}
        {statuses[e.empStatus - 1]}
      </div>
      <footer>
        {e.phone || '—'}
        {actions}
      </footer>
    </>
  )
}
