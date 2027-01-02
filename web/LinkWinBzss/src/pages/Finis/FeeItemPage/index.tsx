import PageTabs from '@shared/components/PageTabs'
import useLanguage from '@shared/i18n/useLanguage'
import { useState } from 'react'
import { findResource } from '@/resources'
import FeeItemsPage from './FeeItemsPage'
import FeeUnitsPage from './FeeUnitsPage'

export default function FeeItemPage() {
  const {
    reference: { text }
  } = useLanguage()
  const [revision, setRevision] = useState(0)
  const resource = findResource('fee-items')
  if (!resource) return null
  return (
    <PageTabs
      defaultActiveKey="items"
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
