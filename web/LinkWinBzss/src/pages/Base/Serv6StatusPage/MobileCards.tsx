import { useStatusLanguage } from './options'
import type { ReactNode } from 'react'
import { Badge } from 'antd'
import { ApartmentOutlined, EyeInvisibleOutlined, EyeOutlined } from '@ant-design/icons'
import type { ListColumn } from '@shared/components/DataList'
import type { Serv6Status } from '@/types/Base/Serv6Status'
import styles from './index.module.css'

export default function MobileCards({
  columns,
  row,
  actions
}: {
  columns: ListColumn<Serv6Status>[]
  row: Serv6Status
  actions: ReactNode
}) {
  const { ui, text } = useStatusLanguage()
  const cell = (key: keyof Serv6Status) => columns.find((c) => c.key === key)?.render(row)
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
        <bdi dir="ltr" aria-label={text('Serv6Status.Code')}>
          {row.statuss}
        </bdi>
        <span>
          {text('Serv6Status.Value')} {row.statusi ?? '—'}
        </span>
        <span>
          {text('Serv6Status.Sort')} {row.sortIndex}
        </span>
      </div>
      <div className={styles.scope}>
        <ApartmentOutlined aria-hidden />
        <span>
          {cell('objectType')} ·{' '}
          {!row.servKindId ? text('Serv6Status.AllBusiness') : cell('servKindId')} ·{' '}
          {!row.servTypeId ? text('Serv6Status.AllSubtypes') : cell('servTypeId')} ·{' '}
          {cell('servItemId')}
        </span>
      </div>
      <div>
        {text('Serv6Status.ParentShort')} {cell('parentId')} · Y {cell('nxStatusiY')} · N{' '}
        {cell('nxStatusiN')} ·{' '}
        {row.canCancel ? text('Serv6Status.CancelAllowed') : text('Serv6Status.CancelDenied')}
      </div>
      {row.remark && (
        <div className={styles.remark}>
          {text('Serv6Status.Remark')} {row.remark}
        </div>
      )}
      <footer>
        <span className={styles.flags}>
          {row.isVisibled ? <EyeOutlined aria-hidden /> : <EyeInvisibleOutlined aria-hidden />}
          {row.isVisibled ? text('Serv6Status.Visible') : text('Serv6Status.Hidden')} ·{' '}
          {row.isFinished ? text('Serv6Status.Finished') : text('Serv6Status.NotFinished')}
        </span>
        {actions}
      </footer>
    </>
  )
}
