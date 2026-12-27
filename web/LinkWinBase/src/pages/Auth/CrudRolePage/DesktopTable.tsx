import type { CrudRoleDto } from '@/types/Auth/CrudRole'
import { roleActions } from '@/pages/Crud/RoleActions'

export function presentationFor(open: (role: CrudRoleDto, tab: 'features' | 'members') => void) {
  return roleActions('分配功能', 'features', open)
}
