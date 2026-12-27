import type { Directory, Employee } from '@/types/Auth/Organization'
import { statuses, type OrgText } from '@/components/Organization/model'
export function mobileCard(
  e: Employee,
  actions: React.ReactNode,
  data: Directory,
  _scope: Set<number> | null,
  text: OrgText
) {
  const main = e.assignments.find((a) => a.effective && a.isPrimary)
  return (
    <>
      <header>
        <strong>{e.empName}</strong>
        <small>{e.empCode}</small>
      </header>
      <div>
        {data.companies.find((c) => c.value === e.companyId)?.label ?? text('Employee.NoCompany')}
      </div>
      <div>
        {data.departments.find((d) => d.id === main?.deptId)?.displayName ??
          text('Employee.NoPrimary')}{' '}
        · {statuses(text)[e.empStatus - 1]}
      </div>
      <footer>
        {e.phone || '—'}
        {actions}
      </footer>
    </>
  )
}
