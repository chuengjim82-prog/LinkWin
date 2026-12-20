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
  const cell = (key: string) => columns.find((c) => c.key === key)?.render(row)
  return (
    <>
      <div>
        {cell('defStatusId')}
        {cell('isActived')}
      </div>
      <small>
        {cell('statuss')} · 状态值 {cell('statusi')}
      </small>
      <p>
        操作对象 {cell('objectType')} · 业务子类 {cell('servTypeId')}
      </p>
      {row.remark && <p>{row.remark}</p>}
      <footer>
        <small>排序 {cell('defStatusIndex')}</small>
        {actions}
      </footer>
    </>
  )
}
