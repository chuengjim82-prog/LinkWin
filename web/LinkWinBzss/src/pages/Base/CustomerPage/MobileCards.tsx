import type { ReactNode } from 'react'
import type { ListColumn } from '@shared/components/DataList'
import PartnerCard from '@/components/PartnerCard'
import type { ResourceRow } from '@/components/Resource/ResourcePage'
export default function MobileCards({
  row,
  buttons,
  columns
}: {
  row: ResourceRow
  buttons: ReactNode
  columns: ListColumn<ResourceRow>[]
}) {
  const filled = (key: string) => {
    const value = row[key]
    return typeof value === 'string' ? !!value.trim() : value != null
  }
  return (
    <PartnerCard
      row={row}
      columns={columns}
      buttons={buttons}
      fields={['countryId', 'cityName', 'contact', 'phone'].filter(filled)}
      extra={['email', 'address', 'saleManId', 'mercherId', 'remark'].filter(filled)}
    />
  )
}
