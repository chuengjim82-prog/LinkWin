import { columnWidths } from './DesktopTable'
import { cardHeader } from './MobileCards'
import type { ResourceDef } from '@/resources'
import { ResourcePage } from '@/components/Resource/ResourcePage'
import { useFeeItemFields } from '@/components/Resource/useFeeItemFields'
import styles from './index.module.css'

export default function FeeItemsPage({
  resource,
  revision
}: {
  resource: ResourceDef
  revision: number
}) {
  const { fields, notice } = useFeeItemFields(resource, revision)
  return (
    <section className={styles.items} aria-label={resource.title}>
      {notice}
      <ResourcePage
        columnWidths={columnWidths}
        cardHeader={cardHeader}
        resource={{ ...resource, fields }}
      />
    </section>
  )
}
