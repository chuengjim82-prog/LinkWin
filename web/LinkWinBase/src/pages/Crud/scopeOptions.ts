import type { getLanguage } from '@shared/i18n/useLanguage'

export function scopeOptions(text: ReturnType<typeof getLanguage>['reference']['text']) {
  return [
    text('RolePermission.Self'),
    text('RolePermission.Department'),
    text('RolePermission.DepartmentTree'),
    text('RolePermission.Company'),
    text('RolePermission.Companies'),
    text('RolePermission.Departments'),
    text('RolePermission.Employees'),
    text('RolePermission.AllData')
  ].map((label, index) => ({ label, value: index + 1 }))
}
