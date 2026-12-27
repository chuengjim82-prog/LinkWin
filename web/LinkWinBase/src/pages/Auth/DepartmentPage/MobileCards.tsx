import type { Directory, Employee } from '@/types/Auth/Organization'
import { empTypes, type OrgText } from '@/components/Organization/model'
export function mobileCard(
  e: Employee,
  actions: React.ReactNode,
  data: Directory,
  scope: Set<number> | null,
  text: OrgText
) {
  return (
    <>
      <header>
        <strong>{e.empName}</strong>
        <small>{e.empCode}</small>
      </header>
      <div>
        {data.companies.find((c) => c.value === e.companyId)?.label ?? text('Employee.NoCompany')}
      </div>
      {e.assignments
        .filter((a) => a.effective && scope?.has(a.deptId))
        .map((a) => (
          <div key={a.id}>
            {data.departments.find((d) => d.id === a.deptId)?.displayName} ·{' '}
            {empTypes(text)[a.empType - 1]}
            {a.isPrimary ? ' · ' + text('Employee.Primary') : ''}
          </div>
        ))}
      <footer>
        {e.phone || '—'}
        {actions}
      </footer>
    </>
  )
}
