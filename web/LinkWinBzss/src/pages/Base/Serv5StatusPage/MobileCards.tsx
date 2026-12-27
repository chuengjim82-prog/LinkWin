import { useStatusLanguage } from './options'
import type { ReactNode } from 'react'
import { Badge } from 'antd'
import { ApartmentOutlined, EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons'
import type { ListColumn } from '@shared/components/DataList'
import type { OrderStatus } from '@/types/Base/Serv5Status'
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
  const { ui, text } = useStatusLanguage()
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
          {row.isActived ? ui('Button.Enable') : ui('Button.Disable')}
        </span>
      </header>
      <div className={styles.codes}>
        <bdi dir="ltr" aria-label={text('OrderStatus.Code')}>
          {row.statuss}
        </bdi>
        <span>
          {text('OrderStatus.Value')} {row.statusi ?? '—'}
        </span>
        <span>
          {text('OrderStatus.Sort')} {row.sortIndex}
        </span>
      </div>
      <div className={styles.scope}>
        <ApartmentOutlined aria-hidden />
        <span>
          {cell('objectType')} ·{' '}
          {!row.servKindId ? text('OrderStatus.AllBusiness') : cell('servKindId')} ·{' '}
          {!row.servTypeId ? text('OrderStatus.AllSubtypes') : cell('servTypeId')} ·{' '}
          {cell('servItemId')}
        </span>
      </div>
      <div>
        {text('OrderStatus.ParentShort')} {cell('parentId')} · Y {cell('nxStatusiY')} · N{' '}
        {cell('nxStatusiN')} ·{' '}
        {row.canCancel ? text('OrderStatus.CancelAllowed') : text('OrderStatus.CancelDenied')}
      </div>
      {row.remark && (
        <div className={styles.remark}>
          {text('OrderStatus.Remark')} {row.remark}
        </div>
      )}
      <footer>
        <span className={styles.flags}>
          {row.isVisibled ? <EyeOutlined aria-hidden /> : <EyeInvisibleOutlined aria-hidden />}
          {row.isVisibled ? text('OrderStatus.Visible') : text('OrderStatus.Hidden')} ·{' '}
          {row.isFinished ? text('OrderStatus.Finished') : text('OrderStatus.NotFinished')}
        </span>
        {actions}
      </footer>
    </>
  )
}
