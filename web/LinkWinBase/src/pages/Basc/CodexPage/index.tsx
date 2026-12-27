import { codexResource as resource } from '@/resources/definitions'
import FlatResourceList from '@/pages/Crud/FlatResourceList'
import { desktopColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'

export default function CodexPage() {
  return (
    <FlatResourceList
      resource={resource}
      columns={desktopColumns}
      cardClassName={styles.card}
      cardLabel={(row) => row.name}
      cardContent={(row, actions) => <MobileCards row={row} actions={actions} />}
    />
  )
}
