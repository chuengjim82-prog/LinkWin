import { ApartmentOutlined, AppstoreOutlined, MailOutlined } from '@ant-design/icons'
import type useLanguage from '@shared/i18n/useLanguage'
import { grantedApps } from './DesktopTable'
import type { UserDto } from '@/types/Auth/User'
import styles from './index.module.css'

export function mobileCard(
  u: UserDto,
  actions: React.ReactNode,
  language: ReturnType<typeof useLanguage>
) {
  const {
    reference: { text }
  } = language
  const languageName =
    u.language &&
    language.languages.length &&
    !language.languages.some((item) => item.language === u.language)
      ? text('User.InactiveLanguage')
      : u.languageName || text('User.System')
  return (
    <div className={styles.card}>
      <header>
        <strong>{u.nickName}</strong>
        <bdi>{u.userName}</bdi>
        <span data-enabled={u.isActived}>
          {text(u.isActived ? 'AppsUser.Enabled' : 'AppsUser.Disabled')}
        </span>
      </header>
      <div>
        <ApartmentOutlined aria-label={text('User.employeeName')} />
        {[u.employeeName, u.companyName, u.departmentName].filter(Boolean).join(' · ') ||
          text('User.NoEmployee')}
      </div>
      {u.email && (
        <div>
          <MailOutlined aria-label={text('User.email')} />
          <bdi>{u.email}</bdi>
        </div>
      )}
      <div>
        <AppstoreOutlined aria-label={text('User.grantedApps')} />
        {grantedApps(u, language) || text('User.NoApps')}
      </div>
      <div className={styles.language}>
        {text('User.language')} <bdi>{languageName}</bdi>
      </div>
      <footer>{actions}</footer>
    </div>
  )
}
