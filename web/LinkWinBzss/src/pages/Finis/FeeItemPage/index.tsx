import useLanguage from '@shared/i18n/useLanguage'
import { useState } from 'react'
import { Tabs } from 'antd'
import { findResource } from '@/resources'
import FeeItemsPage from './FeeItemsPage'
import FeeUnitsPage from './FeeUnitsPage'
import styles from './index.module.css'

export default function FeeItemPage() {
  const {
    reference: { text }
  } = useLanguage()
  const [revision, setRevision] = useState(0)
  const resource = findResource('fee-items')
  if (!resource) return null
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
