import type { ReactNode } from 'react'
import type { ListColumn } from '@shared/components/DataList'
import type { CustPort } from '@/types/Base/CustPort'

type Props = { row: CustPort; columns: ListColumn<CustPort>[]; actions: ReactNode }

export default function MobileCards({ row, columns, actions }: Props) {
  const cell = (key: keyof CustPort) => columns.find((column) => column.key === key)?.render(row)
  return (
    <>
      <header>
        <div>{cell('names')}</div>
        {cell('isActived')}
      </header>
      <div>
        <bdi>#{row.num}</bdi> · {cell('code')} · <span>{cell('portType')}</span>
      </div>
      <div>{cell('countryId')}</div>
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
