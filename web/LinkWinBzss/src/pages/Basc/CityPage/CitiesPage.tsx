import { ResourcePage } from '@/components/Resource/ResourcePage'
import { findResource } from '@/resources'
import { columnWidths } from './DesktopTable'
import { cardHeader } from './MobileCards'
import styles from './index.module.css'

export default function CitiesPage({ onChanged }: { onChanged: () => void }) {
  const resource = findResource('city')
  if (!resource) return null
  return (
    <ResourcePage
      resource={resource}
      onChanged={onChanged}
      columnWidths={columnWidths}
      cardHeader={cardHeader}
      mobileCardClass={styles.card}
    />
  )
}
