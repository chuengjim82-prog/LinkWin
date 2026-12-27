import type { SessionRow } from '@/types/Auth/Access'
import type { SessionText, FormatTime } from './DesktopTable'
import styles from './index.module.css'
export function card(s: SessionRow, actions: React.ReactNode, text: SessionText, time: FormatTime) {
  return (
    <div className={styles.card}>
      <strong>
        {s.userName} · {s.nickName}
      </strong>
      <span>
        {text('Session.Login')} {time(s.loginTime)}
      </span>
      <span>
        {text('Session.LastActive')} {time(s.lastActiveTime)}
      </span>
      <span>
        {text('Session.Expiry')} {time(s.expireTime)}
      </span>
      <footer>{actions}</footer>
    </div>
  )
}
