import type { Directory, Employee } from '@/types/Auth/Organization'
import type { ListColumn } from '@shared/components/DataList'
import { Tag } from 'antd'
import { statuses, type OrgText } from '@/components/Organization/model'
export function employeeColumns(
  data: Directory,
  deptIds: Set<number> | null,
  text: OrgText
): ListColumn<Employee>[] {
  const depts = new Map(data.departments.map((d) => [d.id, d.displayName]))
  const users = new Map(data.users.map((u) => [u.value, u.label]))
  const companies = new Map(data.companies.map((c) => [c.value, c.label]))
  return [
    {
      key: 'empName',
      title: text('Employee.Name'),
      width: 136,
      render: (e) => <strong>{e.empName}</strong>
    },
    { key: 'empCode', title: text('Employee.Code'), width: 128, render: (e) => e.empCode },
    {
      key: 'department',
      title: deptIds ? text('Employee.Assigned') : text('Employee.Primary'),
      width: 188,
      render: (e) =>
        e.assignments
          .filter((a) => a.effective && (deptIds ? deptIds.has(a.deptId) : a.isPrimary))
          .map((a) => depts.get(a.deptId))
          .join('、') || '—'
    },
    {
      key: 'company',
      title: text('Employee.Company'),
      width: 180,
      render: (e) => companies.get(e.companyId) ?? text('Employee.NoCompany')
    },
    {
      key: 'empStatus',
      title: text('Employee.Status'),
      width: 108,
      render: (e) => (
        <Tag color={e.empStatus === 1 ? 'green' : 'default'}>
          {statuses(text)[e.empStatus - 1] ?? text('Employee.Unknown')}
        </Tag>
      )
    },
    { key: 'phone', title: text('Employee.Phone'), width: 155, render: (e) => e.phone || '—' },
    {
      key: 'account',
      title: text('Employee.User'),
      width: 166,
      render: (e) => users.get(e.authUserId) ?? text('Employee.Unlinked')
    },
    { key: 'en', title: text('Employee.EnglishName'), width: 150, render: (e) => e.nameEn || '—' }
  ]
}
