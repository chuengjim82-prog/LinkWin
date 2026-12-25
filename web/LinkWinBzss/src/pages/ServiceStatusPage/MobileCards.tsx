import { useStatusLanguage } from '../OrderStatusPage/options'
import type { ReactNode } from 'react'
import type { ServiceStatus } from '@/types/serviceStatus'
import type { ListColumn } from '@shared/components/DataList'
export default function MobileCards({
  row,
  actions,
  columns
}: {
  row: ServiceStatus
  actions: ReactNode
  columns: ListColumn<ServiceStatus>[]
}) {
  const { text } = useStatusLanguage()
  const cell = (key: string) => columns.find((c) => c.key === key)?.render(row)
  return (
    <>
      <div>
        {cell('defStatusId')}
        {cell('isActived')}
      </div>
      <small>
        {cell('statuss')} · {text('OrderStatus.Value')} {cell('statusi')}
      </small>
      <p>
        {text('OrderStatus.Object')} {cell('objectType')} · {text('OrderStatus.Type')}{' '}
        {cell('servTypeId')}
      </p>
      {row.remark && <p>{row.remark}</p>}
      <footer>
        <small>
          {text('OrderStatus.Sort')} {cell('defStatusIndex')}
        </small>
        {actions}
      </footer>
    </>
  )
}
