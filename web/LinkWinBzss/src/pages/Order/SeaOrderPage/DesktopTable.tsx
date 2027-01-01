import { useEffect, useLayoutEffect, useState, type ReactNode, type RefObject } from 'react'
import { Tag } from 'antd'
import { utcInstant, formatInstant } from '@shared/timeZone'
import type { ListColumn } from '@shared/components/DataList'
import type { Options } from '@/types/Order/SeaOrder'
import { displayStatus, format, statusDef, statusId } from './model'
import type { ColumnGroup, Field, SeaRow } from './listColumns'
import useSeaText from './useSeaText'
import styles from './SeaList.module.css'

export type Cell = (row: SeaRow, key: Field) => ReactNode

function Progress({ row, value }: { row: SeaRow; value: string }) {
  const total = row.ContainerCount ?? 0
  const released = row.ReleasedCount ?? 0
  return (
    <div className={styles.progress}>
      <bdi dir="ltr">{value}</bdi>
      {total > 0 && (
        <span className={styles.track} aria-hidden>
          <span style={{ width: Math.min(100, (100 * released) / total) + '%' }} />
        </span>
      )}
    </div>
  )
}

// 让首屏最后一列与固定操作列对齐，避免只露出半个字段。长表仍可左右滚动。
function fitColumns(columns: ListColumn<SeaRow>[], available: number) {
  if (available <= 0) return
  let total = 0
  let count = 0
  for (const column of columns) {
    const width = column.width ?? 0
    if (total + width > available * 1.08) break
    total += width
    count++
  }
  if (!count || count === columns.length) return
  let remaining = available
  for (const column of columns.slice(0, count)) {
    const width = column.width ?? 0
    column.width = Math.round((remaining * width) / total)
    remaining -= column.width
    total -= width
  }
}

export function useSeaTable(
  groups: ColumnGroup[],
  options: Options,
  onDetail: (orderId: number, containerId?: number) => void,
  viewport: RefObject<HTMLDivElement | null>,
  actionWidth: number
) {
  const { label, tr, base } = useSeaText()
  const [tableWidth, setTableWidth] = useState(0)
  useLayoutEffect(() => {
    const node = viewport.current
    if (!node) return
    const observer = new ResizeObserver(() => {
      if (node.clientWidth) setTableWidth(node.clientWidth)
    })
    observer.observe(node)
    return () => observer.disconnect()
  }, [viewport])

  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30000)
    return () => window.clearInterval(timer)
  }, [])

  function cell(row: SeaRow, key: Field) {
    const value = format(row, key, options)
    if (value === '—') return <span className={styles.muted}>{value}</span>
    if (key === 'OrderNo' || key === 'ContainerNo') {
      return (
        <button
          type="button"
          className={styles.number}
          title={value}
          onClick={() => onDetail(row.OrderId, row.ContainerId)}
        >
          <bdi>{value}</bdi>
        </button>
      )
    }
    if (key === 'OrderStatus' || key === 'ContainerStatus' || key === 'OrderStage') {
      const def = statusDef(
        options,
        key,
        Number(displayStatus(row, key)),
        row.ServTypeId,
        statusId(row, key)
      )
      return (
        <Tag title={value} color={def?.DisColor || 'default'}>
          {value}
        </Tag>
      )
    }
    if (key === 'Progress') return <Progress row={row} value={value} />
    if (
      key === 'DeadlineAt' &&
      (row.OrderStage === 31 || (row.OrderStatus === 30 && row.OrderStage === 20)) &&
      row.DeadlineAt
    ) {
      const mins = Math.ceil((utcInstant(row.DeadlineAt).valueOf() - now) / 60000)
      if (Number.isFinite(mins)) {
        const text =
          mins <= 0
            ? tr('Overdue', '已超期', 'Overdue', 'متأخر')
            : tr('Remaining', '剩余', 'Remaining', 'متبقي')
        return (
          <Tag color={mins <= 0 ? 'red' : 'orange'} title={value}>
            {text}{' '}
            <bdi dir="ltr">
              {Math.floor(Math.abs(mins) / 60)}h {Math.abs(mins) % 60}m
            </bdi>
          </Tag>
        )
      }
    }
    if (key === 'LastReturnDay' && row.ContainerStatus === 80 && row.LastReturnDay) {
      return (
        <Tag
          color={
            String(row.LastReturnDay).slice(0, 10) < formatInstant(now).slice(0, 10)
              ? 'red'
              : 'orange'
          }
        >
          {value}
        </Tag>
      )
    }
    if (key === 'ReturnedPortCount' && row.ReturnedPortCount) return <Tag color="red">{value}</Tag>
    return <bdi title={value}>{value}</bdi>
  }

  const columns: ListColumn<SeaRow>[] = []
  const idWidth = 70
  for (const [width, first, second] of groups) {
    const title = second ? label(first) + ' / ' + label(second) : label(first)
    columns.push({
      key: first,
      title,
      width: base === 'zh' ? width : Math.max(width, Math.min(252, title.length * 6.4 + 28)),
      render: (row) => {
        const sub = second && format(row, second, options)
        // 待确认、待审核等订单的两级状态同名，只显示一次。
        const showSub =
          sub && sub !== '—' && (second !== 'OrderStage' || sub !== format(row, first, options))
        return (
          <div className={styles.cell}>
            <div>{cell(row, first)}</div>
            {second && showSub && (
              <div className={styles.sub}>
                {second === 'OrderStage' ? <span title={sub}>{sub}</span> : cell(row, second)}
              </div>
            )}
          </div>
        )
      }
    })
  }
  const available = tableWidth - idWidth - actionWidth
  if (available < 490 && available > 0 && columns[2]?.key === 'OrderStatus') {
    // 平板侧栏展开时优先显示单号、状态和操作。
    const [status] = columns.splice(2, 1)
    columns.splice(1, 0, status)
  }
  if (available >= 600 && (columns[0]?.key === 'OrderNo' || columns[0]?.key === 'ContainerNo')) {
    columns[0].fixed = 'left'
  }
  fitColumns(columns, available)
  columns.unshift({
    key: 'id',
    title: 'ID',
    width: idWidth,
    render: (row) => (
      <span className={styles.id} title={String(row.id)}>
        {row.id}
      </span>
    )
  })
  return { cell, columns }
}
