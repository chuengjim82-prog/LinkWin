import useLanguage from '@shared/i18n/useLanguage'
import { usePageSize } from '@shared/hooks/useListPreferences'
import { usePageTitle } from '@/branding'
import { dataInfoResource } from '@/resources/definitions'
import ResourceCrudPage from '@/pages/Crud/ResourceCrudPage'
import { columns } from './DesktopTable'
import { mobileCard } from './MobileCards'
import styles from './index.module.css'

export default function DataInfoPage() {
  const {
    reference: { text }
  } = useLanguage()
  usePageTitle(text('DataInfo.Manage'))
  const [size, setSize] = usePageSize('/auth/data-info')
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
