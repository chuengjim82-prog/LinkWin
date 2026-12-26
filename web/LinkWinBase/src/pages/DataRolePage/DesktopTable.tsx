import type { DataRoleDto } from '@/types/auth'
import { roleActions } from '../Crud/RoleActions'

export function presentationFor(open: (role: DataRoleDto, tab: 'rules' | 'members') => void) {
  return roleActions('数据范围', 'rules', open)
}
