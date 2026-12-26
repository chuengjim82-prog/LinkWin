import type { CrudRoleDto } from '@/types/auth'
import { roleActions } from '../Crud/RoleActions'

export function presentationFor(open: (role: CrudRoleDto, tab: 'features' | 'members') => void) {
  return roleActions('分配功能', 'features', open)
}
