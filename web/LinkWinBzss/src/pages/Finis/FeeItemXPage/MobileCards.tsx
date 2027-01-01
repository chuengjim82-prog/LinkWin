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
        {columns.find((c) => c.key === 'servTypeIds')?.title} {cell('servTypeIds')} · 基础服务{' '}
        {cell('servItemId')}
      </p>
      <p>
        费用单位 {cell('feeUnitId')} · 收费对象 {cell('suppType')}
        {row.isReimb ? ' · 实报实销' : ''}
      </p>
      {row.remark && <p>{row.remark}</p>}
      <footer>
        <small>排序 {row.sortIndex}</small>
        {actions}
      </footer>
    </>
  )
}
