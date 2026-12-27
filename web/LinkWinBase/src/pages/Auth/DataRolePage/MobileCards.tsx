import type { DataRoleDto } from '@/types/Auth/DataRole'
export function mobileCard(row: DataRoleDto, actions: React.ReactNode, name: React.ReactNode) {
  return (
    <div>
      <strong>{name}</strong> · <bdi>{row.roleCode}</bdi>
      <div>{row.isActived ? '启用' : '停用'}</div>
      {actions}
    </div>
  )
}
