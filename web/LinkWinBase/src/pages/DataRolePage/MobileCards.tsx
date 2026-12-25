import type { DataRoleDto } from '@/types/auth'
export function mobileCard(
  row: DataRoleDto,
  actions: React.ReactNode,
  grant: (row: DataRoleDto) => React.ReactNode
) {
  return (
    <div>
      <strong>{row.roleName}</strong> · {row.roleCode}
      <div>
        {row.isActived ? '启用' : '停用'} {grant(row)}
      </div>
      {actions}
    </div>
  )
}
