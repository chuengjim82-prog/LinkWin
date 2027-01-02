import type { ReactNode } from 'react'
import type { FeeItemX } from '@/types/Finis/FeeItemX'
import type { ListColumn } from '@shared/components/DataList'
export default function MobileCards({
  row,
  actions,
  columns
}: {
  row: FeeItemX
  actions: ReactNode
  columns: ListColumn<FeeItemX>[]
}) {
  const title = (key: string) => columns.find((c) => c.key === key)?.title
  const cell = (key: string) => columns.find((c) => c.key === key)?.render(row)
  return (
    <>
      <div>
        <div>
          {cell('feeItemId')} {cell('usage')}
        </div>
        {cell('feeItemIsActived')}
      </div>
      <p>
        {title('servTypeIds')} {cell('servTypeIds')} · {title('servItemId')} {cell('servItemId')}
      </p>
      <p>
        {title('feeUnitId')} {cell('feeUnitId')} · {title('suppType')} {cell('suppType')}
        {row.isReimb ? ' · ' + title('isReimb') : ''}
      </p>
      {row.remark && <p>{row.remark}</p>}
      <footer>
        <small>
          {title('sortIndex')} {row.sortIndex}
        </small>
        {actions}
      </footer>
    </>
  )
}
