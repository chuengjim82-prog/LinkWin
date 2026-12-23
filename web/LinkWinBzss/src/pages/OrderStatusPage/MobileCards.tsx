import type { ReactNode } from 'react'
import { Badge } from 'antd'
import { ApartmentOutlined, EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons'
import type { ListColumn } from '@shared/components/DataList'
import type { OrderStatus } from '@/types/orderStatus'
import styles from './index.module.css'

export default function MobileCards({
  columns,
  row,
  actions
}: {
  columns: ListColumn<OrderStatus>[]
  row: OrderStatus
  actions: ReactNode
}) {
  const cell = (key: keyof OrderStatus) => columns.find((c) => c.key === key)?.render(row)
  return (
    <>
      <header>
        <div className={styles.title}>
          {cell('names')}
          <span>{cell('statusLevel')}</span>
        </div>
        <span className={styles.enabled}>
          <Badge status={row.isActived ? 'success' : 'default'} />
          {row.isActived ? '启用' : '停用'}
        </span>
      </header>
      <div className={styles.codes}>
        <bdi dir="ltr" aria-label="状态码">
          {row.statuss}
        </bdi>
        <span>状态值 {row.statusi ?? '—'}</span>
        <span>排序 {row.sortIndex}</span>
      </div>
      <div className={styles.scope}>
        <ApartmentOutlined aria-hidden />
        <span>
          {cell('objectType')} · {!row.servKindId ? '全部业务' : cell('servKindId')} ·{' '}
          {!row.servTypeId ? '全部子类' : cell('servTypeId')}
        </span>
      </div>
      <div>
        上级 {cell('parentId')} · Y {cell('nxStatusiY')} · N {cell('nxStatusiN')} ·{' '}
        {row.canCancel ? '可取消' : '不可取消'}
      </div>
      {row.remark && <div className={styles.remark}>备注 {row.remark}</div>}
      <footer>
        <span className={styles.flags}>
          {row.isVisibled ? <EyeOutlined aria-hidden /> : <EyeInvisibleOutlined aria-hidden />}
          {row.isVisibled ? '显示' : '隐藏'} · {row.isFinished ? '结束状态' : '非结束状态'}
        </span>
        {actions}
      </footer>
    </>
  )
}
