import { companyResource as resource } from '@/resources/definitions'
import FlatResourceList from '@/pages/Crud/FlatResourceList'
import { desktopColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'

export default function CompanyPage() {
  return (
    <FlatResourceList
      resource={resource}
      inlineLabels
      columns={desktopColumns}
      cardClassName={styles.card}
      cardLabel={(row) => row.nameLc}
      cardContent={(row, actions, columns) => (
        <MobileCards row={row} actions={actions} columns={columns} />
      )}
    />
  )
}
