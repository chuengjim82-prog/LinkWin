import type useLanguage from '@shared/i18n/useLanguage'
import type { UserDto } from '@/types/Auth/User'
export function grantedApps(u: UserDto, { ui }: ReturnType<typeof useLanguage>) {
  return u.isAdmin ? ui('Form.AllApps') : u.grantedApps
}
export function columns(language: ReturnType<typeof useLanguage>) {
  const {
    reference: { text }
  } = language
  return [
    {
      key: 'employeeName',
      title: text('User.employeeName'),
      width: 130,
      render: (u: UserDto) => u.employeeName || '—'
    },
    {
      key: 'companyName',
      title: text('User.companyName'),
      width: 170,
      render: (u: UserDto) => u.companyName || '—'
    },
    {
      key: 'departmentName',
      title: text('User.departmentName'),
      width: 150,
      render: (u: UserDto) => u.departmentName || '—'
    },
    {
      key: 'grantedApps',
      title: text('User.grantedApps'),
      width: 200,
      render: (u: UserDto) => grantedApps(u, language) || '—'
    }
  ]
}
