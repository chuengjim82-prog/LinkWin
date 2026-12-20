import { cityResource as resource } from '@/resources/definitions'
import FlatResourceList from '../Crud/FlatResourceList'
import { desktopColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'

export default function CityPage() {
  return (
    <FlatResourceList
      resource={resource}
      columns={desktopColumns}
      cardClassName={styles.card}
      cardLabel={(row) => row.displayName || row.names?.zh || row.nameLc || String(row.id)}
      cardContent={(row, actions, columns) => (
        <MobileCards row={row} actions={actions} columns={columns} />
      )}
    />
  )
}
