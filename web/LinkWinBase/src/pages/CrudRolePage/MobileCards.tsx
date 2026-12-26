import type { CrudRoleDto } from '@/types/auth'
export function mobileCard(
  row: CrudRoleDto,
  actions: React.ReactNode,
  grant: (row: CrudRoleDto) => React.ReactNode
) {
  return (
    <div>
      <strong>{row.roleName}</strong> · <bdi>{row.roleCode}</bdi>
      <div>{row.isActived ? '启用' : '停用'}</div>
      <footer>
        {grant(row)}
        {actions}
      </footer>
    </div>
  )
}
