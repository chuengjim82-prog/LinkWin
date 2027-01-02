import type { ReactNode } from 'react'
import type { ListColumn } from '@shared/components/DataList'
import type { PodPort } from '@/types/Base/PodPort'

type Props = { row: PodPort; columns: ListColumn<PodPort>[]; actions: ReactNode }

export default function MobileCards({ row, columns, actions }: Props) {
  const cell = (key: keyof PodPort) => columns.find((column) => column.key === key)?.render(row)
  return (
    <>
      <header>
        <div>{cell('names')}</div>
        {cell('isActived')}
      </header>
      <div>{cell('code')}</div>
      <div>
        {cell('countryId')} · {cell('cityId')}
      </div>
      {(row.contact || row.phone) && (
        <div>
          {row.contact} {row.phone && <bdi>{row.phone}</bdi>}
        </div>
      )}
      {row.address && <div>{row.address}</div>}
      {row.remark && <div>{row.remark}</div>}
      <footer>
        <small>
          {columns.find((column) => column.key === 'sortIndex')?.title} {row.sortIndex}
        </small>
        {actions}
      </footer>
    </>
  )
}
