import Workspace from '@/components/Settlement/Workspace'
import { desktopColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'

export default function ReceivablePage() {
  return (
    <section className={styles.page}>
      <Workspace
        side="AR"
        columns={desktopColumns()}
        cardClassName={styles.card}
        card={(row) => <MobileCards row={row} />}
      />
    </section>
  )
}
