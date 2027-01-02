import type { ReactNode } from 'react'
import { ArrowRightOutlined } from '@ant-design/icons'
import styles from './index.module.css'
import type { ListColumn } from '@shared/components/DataList'
import type { DlvStation } from '@/types/Base/DlvStation'
import type { DlvRoute } from '@/types/Base/DlvRoute'

type Props = { row: DlvRoute; columns: ListColumn<DlvRoute>[]; actions: ReactNode }

export default function MobileCards({ row, columns, actions }: Props) {
  const cell = (key: keyof DlvRoute) => columns.find((column) => column.key === key)?.render(row)
  return (
    <>
      <header>
        <div>{cell('names')}</div>
        {cell('isActived')}
      </header>
      <div>
        {cell('code')} · {cell('countryId')}
      </div>
      <div className={styles.route}>
        <span>{cell('podPortId')}</span>
        <ArrowRightOutlined aria-hidden />
        <span>{cell('destCityId')}</span>
      </div>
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

export function StationCard({
  row,
  columns,
  actions
}: {
  row: DlvStation
  columns: ListColumn<DlvStation>[]
  actions: ReactNode
}) {
  const cell = (key: keyof DlvStation | 'cityNames') =>
    columns.find((column) => column.key === key)?.render(row)
  return (
    <>
      <header>
        <div>{cell('cityStationId')}</div>
        {cell('isActived')}
      </header>
      <div>
        {cell('cityNames')} · {cell('dlvRouteId')}
      </div>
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
