import type useLanguage from '@shared/i18n/useLanguage'
import type { Member } from '@/types/access'
import { scope, dates } from './DesktopTable'
import styles from './index.module.css'
export function card(
  m: Member,
  actions: React.ReactNode,
  text: ReturnType<typeof useLanguage>['reference']['text']
) {
  return (
    <div className={styles.card}>
      <strong>
        {m.userName} · {m.nickName}
      </strong>
      <span>
        {text(m.isActived ? 'AppsUser.Enabled' : 'AppsUser.Disabled')} · {scope(m, text)}
      </span>
      <span>{dates(m, text)}</span>
      {actions}
    </div>
  )
}
