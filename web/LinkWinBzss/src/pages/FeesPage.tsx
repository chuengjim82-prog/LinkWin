import useLanguage from '@shared/i18n/useLanguage'
import { useState } from 'react'
import { Tabs } from 'antd'
import type { ResourceDef } from '@/resources'
import FeeItemsPage from './FeeItemsPage'
import FeeUnitsPage from './FeeUnitsPage'
import styles from './FeesPage.module.css'

export default function FeesPage({ resource }: { resource: ResourceDef }) {
  const {
    reference: { text }
  } = useLanguage()
  const [revision, setRevision] = useState(0)
  return (
    <Tabs
      className={styles.tabs}
      defaultActiveKey="items"
      tabBarGutter={0}
      items={[
        {
          key: 'items',
          label: text('FeeItem.Tab'),
          children: <FeeItemsPage resource={resource} revision={revision} />
        },
        {
          key: 'units',
          label: text('FeeUnit.Tab'),
          children: <FeeUnitsPage onChanged={() => setRevision((value) => value + 1)} />
        }
      ]}
    />
  )
}
