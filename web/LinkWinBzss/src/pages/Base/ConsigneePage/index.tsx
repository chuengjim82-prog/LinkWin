import useLanguage from '@shared/i18n/useLanguage'
import { useConsigneeColumns } from './DesktopTable'
import { ResourcePage } from '@/components/Resource/ResourcePage'
import ConsigneeMobileCard from './MobileCards'
import { ConsigneeFiles, readConsigneeFiles } from './ConsigneeFiles'
import { findResource } from '@/resources'

export default function ConsigneePage() {
  const {
    reference: { text }
  } = useLanguage()
  const columns = useConsigneeColumns()
  const resource = findResource('consignees')
  if (!resource) return null
  return (
    <ResourcePage
      resource={resource}
      desktopColumns={columns}
      mobileCard={(row, buttons, columns) => (
        <ConsigneeMobileCard row={row} buttons={buttons} columns={columns} />
      )}
      extraColumn={{
        title: text('Consignee.RelatedFiles'),
        width: 248,
        render: (row, reload) => (
          <ConsigneeFiles
            consigneeId={row.id}
            files={readConsigneeFiles(row.files)}
            onChanged={reload}
          />
        )
      }}
    />
  )
}
