import { ResourcePage } from '@/components/Resource/ResourcePage'
import { customerDefinition } from './Editor'
import { useCustomerColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'
import card from '@/components/PartnerCard.module.css'
export default function CustomerPage() {
  const columns = useCustomerColumns()
  return (
    <ResourcePage
      resource={customerDefinition}
      drawerEditor
      desktopColumns={columns}
      mobileCardClass={[card.card, styles.customer].join(' ')}
      mobileCard={(row, buttons, cols) => (
        <MobileCards row={row} buttons={buttons} columns={cols} />
      )}
    />
  )
}
