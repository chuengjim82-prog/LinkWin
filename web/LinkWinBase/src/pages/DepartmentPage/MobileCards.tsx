import type { Directory, Employee } from '@/types/organization'
import { empTypes } from './model'
export function mobileCard(
  e: Employee,
  actions: React.ReactNode,
  data: Directory,
  scope: Set<number> | null
) {
  return (
    <>
      <header>
        <strong>{e.empName}</strong>
        <small>{e.empCode}</small>
      </header>
      {e.assignments
        .filter((a) => a.effective && scope?.has(a.deptId))
        .map((a) => (
          <div key={a.id}>
            {data.departments.find((d) => d.id === a.deptId)?.displayName} ·{' '}
            {empTypes[a.empType - 1]}
            {a.isPrimary ? ' · 主部门' : ''}
          </div>
        ))}
      <footer>
        {e.phone || '—'}
        {actions}
      </footer>
    </>
  )
}
