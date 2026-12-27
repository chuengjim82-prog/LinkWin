import type { CrudRoleDto } from '@/types/Auth/CrudRole'
export function mobileCard(row: CrudRoleDto, actions: React.ReactNode, name: React.ReactNode) {
  return (
    <div>
      <strong>{name}</strong> · <bdi>{row.roleCode}</bdi>
      <div>{row.isActived ? '启用' : '停用'}</div>
      {actions}
    </div>
  )
}
