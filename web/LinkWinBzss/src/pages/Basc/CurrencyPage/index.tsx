import { ResourcePage } from '@/components/Resource/ResourcePage'
import { findResource } from '@/resources'
import { columnWidths } from './DesktopTable'
import { cardHeader } from './MobileCards'
import styles from './index.module.css'

export default function CurrencyPage() {
  const resource = findResource('currency')
  if (!resource) return null
  return (
    <ResourcePage
      resource={resource}
      columnWidths={columnWidths}
      cardHeader={cardHeader}
      mobileCardClass={styles.card}
    />
  )
}
