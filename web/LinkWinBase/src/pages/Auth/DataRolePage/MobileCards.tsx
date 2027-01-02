import { getLanguage } from '@shared/i18n/useLanguage'
import type { DataRoleDto } from '@/types/Auth/DataRole'
export function mobileCard(row: DataRoleDto, actions: React.ReactNode, name: React.ReactNode) {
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
