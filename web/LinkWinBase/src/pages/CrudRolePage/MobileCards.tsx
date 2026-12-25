import type { CrudRoleDto } from '@/types/auth'
export function mobileCard(
  row: CrudRoleDto,
  actions: React.ReactNode,
  grant: (row: CrudRoleDto) => React.ReactNode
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
