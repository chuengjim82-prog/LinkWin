import type { DataRoleDto } from '@/types/Auth/DataRole'
import { roleActions } from '@/pages/Crud/RoleActions'

export function presentationFor(open: (role: DataRoleDto, tab: 'rules' | 'members') => void) {
  return roleActions('数据范围', 'rules', open)
}
