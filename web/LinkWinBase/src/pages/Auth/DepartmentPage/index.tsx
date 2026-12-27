import Organization from '@/components/Organization/Organization'
import { employeeColumns } from './DesktopTable'
import { mobileCard } from './MobileCards'
import styles from './index.module.css'
export default function DepartmentPage() {
  return (
    <Organization
      departments={true}
      columns={employeeColumns}
      card={mobileCard}
      cardClass={styles.card ?? ''}
    />
  )
}
