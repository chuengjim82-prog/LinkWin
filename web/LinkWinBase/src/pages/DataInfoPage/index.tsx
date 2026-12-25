import useLanguage from '@shared/i18n/useLanguage'
import { useState } from 'react'
import { usePageTitle } from '@/branding'
import { dataInfoResource } from '@/resources/definitions'
import ResourceCrudPage from '../Crud/ResourceCrudPage'
import { columns } from './DesktopTable'
import { mobileCard } from './MobileCards'
import styles from './index.module.css'

export default function DataInfoPage() {
  const {
    reference: { text }
  } = useLanguage()
  usePageTitle(text('DataInfo.Manage'))
  const [size, setSize] = useState(20)
  return (
    <ResourceCrudPage
      resource={{
        ...dataInfoResource,
        readOnlyReason: (row) =>
          dataInfoResource.readOnlyReason(row) ? text('DataInfo.ReadOnly') : undefined
      }}
      size={size}
      onSizeChange={setSize}
      extraColumns={columns(text)}
      mobileCard={(row, actions) => mobileCard(row, actions, text, styles.card)}
    />
  )
}
