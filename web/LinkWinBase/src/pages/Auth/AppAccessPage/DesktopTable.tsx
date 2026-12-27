import type useLanguage from '@shared/i18n/useLanguage'
import type { Member } from '@/types/Auth/Access'
import type { AppMember } from './useAppMembers'
type Text = ReturnType<typeof useLanguage>['reference']['text']
export function scope(m: Member, text: Text) {
  return text(!m.granted ? 'AppsUser.None' : m.isAdmin ? 'AppsUser.Admin' : 'AppsUser.Standard')
}
export function dates(m: Member, text: Text) {
  if (!m.granted) return '—'
  const unlimited = text('AppsUser.Unlimited')
  const end = m.endDate?.slice(0, 10)
  return text('AppsUser.Range', {
    start: m.begDate?.slice(0, 10) || unlimited,
    end: end === '9999-12-31' ? text('AppsUser.NoExpiry') : end || unlimited
  })
}
export function columns(text: Text) {
  return [
    { key: 'user', title: text('AppsUser.Login'), render: (m: Member) => m.userName },
    { key: 'nick', title: text('AppsUser.Nickname'), render: (m: Member) => m.nickName },
    {
      key: 'app',
      title: text('AppsUser.AppName'),
      width: 120,
      render: (m: AppMember) => m.app.name
    },
    {
      key: 'status',
      title: text('AppsUser.Status'),
      render: (m: Member) => text(m.isActived ? 'AppsUser.Enabled' : 'AppsUser.Disabled')
    },
    { key: 'scope', title: text('AppsUser.Type'), render: (m: Member) => scope(m, text) },
    {
      key: 'dates',
      title: text('AppsUser.Period'),
      width: 240,
      render: (m: Member) => dates(m, text)
    }
  ]
}
