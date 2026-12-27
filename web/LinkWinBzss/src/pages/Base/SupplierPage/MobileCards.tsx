import type { ReactNode } from 'react'
import type { ListColumn } from '@shared/components/DataList'
import type { Supplier } from './useSuppliers'
import PartnerCard from '@/components/PartnerCard'

export default function MobileCards({
  row,
  buttons,
  columns
}: {
  row: Supplier
  buttons: ReactNode
  columns: ListColumn<Supplier>[]
}) {
  const cell = (key: string) => columns.find((column) => column.key === key)?.render(row)
  const detailKeys = ['webUrl', 'address', 'remark'] as const
  const extra = detailKeys.filter((key) => row[key]?.trim())
  const fields = columns.filter(
    (column) =>
      column.key === 'countryId' ||
      (column.key === 'contact' && row.contact) ||
      (column.key === 'phone' && row.phone) ||
      (column.key === 'sortIndex' && row.sortIndex != null)
  )

  return (
    <PartnerCard
      row={row}
      columns={columns}
      buttons={buttons}
      fields={fields.map((c) => c.key)}
      extra={extra}
      meta={<span>{cell('suppType')}</span>}
    />
  )
}
