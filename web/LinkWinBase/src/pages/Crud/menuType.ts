import { AppsMenuType, isAppsMenuType } from '@/types/auth'

const labels: Record<AppsMenuType, string> = {
  [AppsMenuType.Directory]: '目录',
  [AppsMenuType.Menu]: '菜单'
}

export const appsMenuTypeOptions = Object.values(AppsMenuType).map((value) => ({
  value,
  label: labels[value]
}))

export function appsMenuTypeLabel(value: unknown): string {
  return isAppsMenuType(value) ? labels[value] : '未识别类型'
}
