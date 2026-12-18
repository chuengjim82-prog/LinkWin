import { useState } from 'react'
import { Tabs } from 'antd'
import type { ResourceDef } from '@/resources'
import FeeItemsPage from './FeeItemsPage'
import FeeUnitsPage from './FeeUnitsPage'
import styles from './FeesPage.module.css'

export default function FeesPage({ resource }: { resource: ResourceDef }) {
  const [revision, setRevision] = useState(0)
  return (
    <Tabs
      className={styles.tabs}
      defaultActiveKey="items"
      tabBarGutter={0}
      indicator={{ size: 56, align: 'center' }}
      items={[
        {
          key: 'items',
          label: '费用项目',
          children: <FeeItemsPage resource={resource} revision={revision} />
        },
        {
          key: 'units',
          label: '费用单位',
          children: <FeeUnitsPage onChanged={() => setRevision((value) => value + 1)} />
        }
      ]}
    />
  )
}
