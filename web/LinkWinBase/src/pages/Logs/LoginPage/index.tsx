import LogList from '@/components/LogList'
import { useHeadings } from './DesktopTable'
import { cardLabel } from './MobileCards'
import styles from './index.module.css'

export default function LoginPage() {
  const headings = useHeadings()
  return <LogList kind="login" headings={headings} cardLabel={cardLabel} className={styles.page} />
}
