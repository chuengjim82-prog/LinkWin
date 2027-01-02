import { getLanguage } from '@shared/i18n/useLanguage'
import type { CrudRoleDto } from '@/types/Auth/CrudRole'
import { roleActions } from '@/pages/Crud/RoleActions'

export function presentationFor(open: (role: CrudRoleDto, tab: 'features' | 'members') => void) {
  const {
    reference: { text }
  } = getLanguage()

  return roleActions(text('CrudRole.Assign'), 'features', open)
}
