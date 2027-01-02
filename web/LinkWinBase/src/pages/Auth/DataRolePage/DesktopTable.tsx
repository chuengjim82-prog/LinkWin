import { getLanguage } from '@shared/i18n/useLanguage'
import type { DataRoleDto } from '@/types/Auth/DataRole'
import { roleActions } from '@/pages/Crud/RoleActions'

export function presentationFor(open: (role: DataRoleDto, tab: 'rules' | 'members') => void) {
  const {
    reference: { text }
  } = getLanguage()

  return roleActions(text('RolePermission.Scope'), 'rules', open)
}
