import { columnWidths } from './DesktopTable'
import { cardHeader } from './MobileCards'
import type { ResourceDef } from '@/resources'
import { ResourcePage } from '@/components/Resource/ResourcePage'
import { useFeeItemFields } from '@/components/Resource/useFeeItemFields'

export default function FeeItemsPage({
  resource,
  revision
}: {
  resource: ResourceDef
  revision: number
}) {
  const { fields, notice } = useFeeItemFields(resource, revision)
  return (
    <>
      {notice}
      <ResourcePage
        columnWidths={columnWidths}
        cardHeader={cardHeader}
        resource={{ ...resource, fields }}
      />
    </>
  )
}
