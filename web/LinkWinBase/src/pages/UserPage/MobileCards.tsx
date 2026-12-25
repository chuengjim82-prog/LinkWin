import type useLanguage from '@shared/i18n/useLanguage'
import { grantedApps } from './DesktopTable'
import type { UserDto } from '@/types/auth'
import styles from './index.module.css'
export function mobileCard(
  u: UserDto,
  actions: React.ReactNode,
  language: ReturnType<typeof useLanguage>
) {
  const {
    reference: { text }
  } = language
  return (
    <div className={styles.card}>
      <header>
        <strong>
          {u.userName} · {u.nickName}
        </strong>
        {text(u.isActived ? 'AppsUser.Enabled' : 'AppsUser.Disabled')}
      </header>
      <div>
        {[u.employeeName, u.companyName, u.departmentName].filter(Boolean).join(' · ') ||
          text('User.NoEmployee')}
      </div>
      <div>{u.email}</div>
      <div>{grantedApps(u, language) || text('User.NoApps')}</div>
      {actions}
    </div>
  )
}
