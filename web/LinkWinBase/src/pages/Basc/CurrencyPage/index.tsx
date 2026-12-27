import { currencyResource as resource } from '@/resources/definitions'
import FlatResourceList from '@/pages/Crud/FlatResourceList'
import { desktopColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'

export default function CurrencyPage() {
  return (
    <FlatResourceList
      resource={resource}
      columns={desktopColumns}
      cardClassName={styles.card}
      cardLabel={(row) => row.displayName || row.names?.zh || row.code || String(row.id)}
      cardContent={(row, actions, columns) => (
        <MobileCards row={row} actions={actions} columns={columns} />
      )}
    />
  )
}
