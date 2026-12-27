import type { referenceTexts } from '@shared/i18n/reference'
import type { SessionRow } from '@/types/Auth/Access'
export type SessionText = ReturnType<typeof referenceTexts>['text']
export type FormatTime = (value: string) => string
export function columns(text: SessionText, time: FormatTime) {
  return [
    { key: 'account', title: text('Session.Account'), render: (s: SessionRow) => s.userName },
    { key: 'nick', title: text('Session.Nickname'), render: (s: SessionRow) => s.nickName },
    {
      key: 'login',
      title: text('Session.LoginTime'),
      width: 200,
      render: (s: SessionRow) => time(s.loginTime)
    },
    {
      key: 'active',
      title: text('Session.LastActive'),
      width: 200,
      render: (s: SessionRow) => time(s.lastActiveTime)
    },
    {
      key: 'expiry',
      title: text('Session.ExpiryTime'),
      width: 200,
      render: (s: SessionRow) => time(s.expireTime)
    }
  ]
}
