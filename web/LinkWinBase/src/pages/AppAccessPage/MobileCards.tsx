import { CalendarOutlined } from '@ant-design/icons'
import { Tag } from 'antd'
import type useLanguage from '@shared/i18n/useLanguage'
import type { Member } from '@/types/access'
import { scope, dates } from './DesktopTable'
import styles from './index.module.css'
export function card(
  m: Member,
  selection: React.ReactNode,
  actions: React.ReactNode,
  text: ReturnType<typeof useLanguage>['reference']['text'],
  appName?: string
) {
  return (
    <div className={styles.card}>
      {selection}
      <div className={styles.identity}>
        <strong>{m.userName}</strong>
        {m.nickName && m.nickName !== m.userName && (
          <span className={styles.nickname}>{m.nickName}</span>
        )}
        <Tag color={m.isAdmin ? 'purple' : 'blue'}>{scope(m, text)}</Tag>
        <Tag color={m.isActived ? 'green' : 'default'}>
          {text(m.isActived ? 'AppsUser.Enabled' : 'AppsUser.Disabled')}
        </Tag>
      </div>
      <div className={styles.cardActions}>{actions}</div>
      <div className={styles.period}>
        {appName && <span>{appName}</span>}
        <CalendarOutlined aria-label={text('AppsUser.Period')} />
        <span>{m.begDate || m.endDate ? dates(m, text) : text('AppsUser.Unlimited')}</span>
      </div>
    </div>
  )
}
