import LogList from '@/components/LogList'
import { useHeadings } from './DesktopTable'
import { cardLabel } from './MobileCards'
import styles from './index.module.css'

export default function DataChangePage() {
  const headings = useHeadings()
  return (
    <LogList kind="data-change" headings={headings} cardLabel={cardLabel} className={styles.page} />
  )
}
