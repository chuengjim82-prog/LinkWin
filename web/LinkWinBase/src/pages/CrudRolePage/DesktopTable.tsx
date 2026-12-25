import type { CrudRoleDto } from '@/types/auth'
export function columns(grant: (row: CrudRoleDto) => React.ReactNode) {
  return [{ key: 'grants', title: '角色授权', width: 126, render: grant }]
}
