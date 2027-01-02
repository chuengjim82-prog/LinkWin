import { getLanguage } from '@shared/i18n/useLanguage'
import type { CrudRoleDto } from '@/types/Auth/CrudRole'
export function mobileCard(row: CrudRoleDto, actions: React.ReactNode, name: React.ReactNode) {
  const {
    reference: { text }
  } = getLanguage()

  return (
    <div>
      <strong>{name}</strong> · <bdi>{row.roleCode}</bdi>
      <div>{row.isActived ? text('DataRole.isActived') : text('RolePermission.Disabled')}</div>
      {actions}
    </div>
  )
}
