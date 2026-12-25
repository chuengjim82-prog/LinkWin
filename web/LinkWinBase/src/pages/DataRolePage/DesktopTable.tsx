import type { DataRoleDto } from '@/types/auth'
export function columns(grant: (row: DataRoleDto) => React.ReactNode) {
  return [{ key: 'grants', title: '数据授权', width: 126, render: grant }]
}
