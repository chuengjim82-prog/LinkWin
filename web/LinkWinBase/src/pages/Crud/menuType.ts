import type { referenceTexts } from '@shared/i18n/reference'
import { AppsMenuType, isAppsMenuType } from '@/types/Auth/AppsMenu'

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

export function canExpandMenu(item: object, hasChildren: boolean) {
  return hasChildren || ('menuType' in item && item.menuType === AppsMenuType.Directory)
}

export function localizedMenuType(value: unknown, text: ReturnType<typeof referenceTexts>['text']) {
  return !isAppsMenuType(value)
    ? text('AppsMenu.UnknownType')
    : text(value === AppsMenuType.Directory ? 'AppsMenu.Directory' : 'AppsMenu.Menu')
}

export function hierarchyIssue(issue: string, text: ReturnType<typeof referenceTexts>['text']) {
  switch (issue) {
    case '自身或上级存在循环关系':
      return text('AppsMenu.Cycle')
    case '自身或上级的父节点不存在或已删除':
      return text('AppsMenu.MissingAncestor')
    case '自身或上级的父级编号无效':
      return text('AppsMenu.InvalidAncestor')
    case '自身或上级指向自己':
      return text('AppsMenu.Self')
    case '自身或上级存在跨应用父子关系':
      return text('AppsMenu.CrossApp')
    default:
      return issue
  }
}
