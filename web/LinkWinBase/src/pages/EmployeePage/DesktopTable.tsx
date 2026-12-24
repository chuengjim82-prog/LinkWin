import type { Directory, Employee } from '@/types/organization'
import type { ListColumn } from '@shared/components/DataList'
import { Tag } from 'antd'
import { statuses } from '../DepartmentPage/model'
export function employeeColumns(
  data: Directory,
  deptIds: Set<number> | null
): ListColumn<Employee>[] {
  const depts = new Map(data.departments.map((d) => [d.id, d.displayName]))
  const users = new Map(data.users.map((u) => [u.value, u.label]))
  return [
    { key: 'empName', title: '员工姓名', width: 136, render: (e) => <strong>{e.empName}</strong> },
    { key: 'empCode', title: '员工编号', width: 128, render: (e) => e.empCode },
    {
      key: 'department',
      title: deptIds ? '任职部门' : '主部门',
      width: 188,
      render: (e) =>
        e.assignments
          .filter((a) => a.effective && (deptIds ? deptIds.has(a.deptId) : a.isPrimary))
          .map((a) => depts.get(a.deptId))
          .join('、') || '—'
    },
    {
      key: 'empStatus',
      title: '员工状态',
      width: 108,
      render: (e) => (
        <Tag color={e.empStatus === 1 ? 'green' : 'default'}>
          {statuses[e.empStatus - 1] ?? '未知'}
        </Tag>
      )
    },
    { key: 'phone', title: '电话', width: 155, render: (e) => e.phone || '—' },
    {
      key: 'account',
      title: '关联用户',
      width: 166,
      render: (e) => users.get(e.authUserId) ?? '未关联'
    },
    { key: 'en', title: '英文姓名', width: 150, render: (e) => e.nameEn || '—' }
  ]
}
