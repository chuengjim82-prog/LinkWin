import { useState } from 'react'
import type { SeaOrderItem, SeaSearch } from '@/types/Order/SeaOrder'

export type SeaRow = SeaOrderItem & { id: number }
export type Field = keyof SeaOrderItem | 'Progress'
export type ColumnGroup = [width: number, first: Field, second?: Field]

const orderColumns: ColumnGroup[] = [
  [168, 'OrderNo', 'WaybillNo'],
  [208, 'CustomerName', 'ConsigneeName'],
  [152, 'OrderStatus', 'OrderStage'],
  [150, 'ServName', 'ServTypeName'],
  [112, 'Progress'],
  [162, 'CustomsPortId', 'ETA'],
  [156, 'Vessel', 'VoyageNo'],
  [158, 'OrderDate', 'InvoiceNo'],
  [98, 'SignedCount'],
  [98, 'PendingReturnCount'],
  [84, 'ReturnedPortCount'],
  [92, 'ClosedCount'],
  [132, 'DocumentCount'],
  [168, 'ArrivedAt'],
  [172, 'DeadlineAt']
]

const taskColumns: ColumnGroup[] = [
  [168, 'OrderNo', 'WaybillNo'],
  [208, 'CustomerName', 'ConsigneeName'],
  [152, 'OrderStatus', 'OrderStage'],
  [162, 'CustomsPortId', 'ArrivedAt'],
  [172, 'DeadlineAt'],
  [132, 'DocumentCount'],
  [112, 'Progress'],
  [150, 'ServName', 'ServTypeName'],
  [158, 'OrderDate', 'InvoiceNo'],
  [156, 'Vessel', 'VoyageNo'],
  [162, 'ETA'],
  [98, 'SignedCount'],
  [98, 'PendingReturnCount'],
  [84, 'ReturnedPortCount'],
  [92, 'ClosedCount']
]

const containerColumns: ColumnGroup[] = [
  [162, 'ContainerNo', 'SizeType'],
  [126, 'ContainerStatus'],
  [168, 'OrderNo', 'WaybillNo'],
  [208, 'CustomerName', 'SupplierId'],
  [166, 'UpdateTime'],
  [164, 'DeliveryDriver', 'DeliveryPlate'],
  [224, 'DeliveryAddress'],
  [144, 'LastReturnDay'],
  [164, 'PickupDriver', 'PickupPlate'],
  [168, 'SignedTime'],
  [168, 'ReturnedTime'],
  [164, 'CloseReason']
]

function fields(groups: ColumnGroup[]) {
  return groups.flatMap(([, first, second]) => (second ? [first, second] : [first]))
}

function loadColumns(kind: 'order' | 'box', groups: ColumnGroup[]) {
  const all = fields(groups)
  try {
    const stored: unknown = JSON.parse(localStorage.getItem('sea.' + kind) ?? 'null')
    if (Array.isArray(stored)) {
      const saved = all.filter((key) => stored.includes(key))
      if (saved.length) return saved
    }
  } catch {
    // 存储不可用或旧配置损坏时采用默认列。
  }
  return all
}

export const boxSummary = new Set<Field>([
  'Progress',
  'SignedCount',
  'PendingReturnCount',
  'ReturnedPortCount',
  'ClosedCount'
])

export function useSeaColumns(scope: SeaSearch['scope'], hasBoxes: boolean) {
  const [columns, setColumns] = useState(() => ({
    order: loadColumns('order', orderColumns),
    box: loadColumns('box', containerColumns)
  }))
  const kind = scope === 'container' ? 'box' : 'order'
  const groups =
    scope === 'container' ? containerColumns : scope === 'order' ? taskColumns : orderColumns
  const keys = fields(groups).filter((key) => hasBoxes || !boxSummary.has(key))
  const selected = keys.filter((key) => columns[kind].includes(key))
  const visible = selected.length ? selected : keys
  const display: ColumnGroup[] = []
  for (const [width, first, second] of groups) {
    if (visible.includes(first)) {
      display.push([width, first, second && visible.includes(second) ? second : undefined])
    } else if (second && visible.includes(second)) display.push([width, second])
  }

  function change(values: Field[]) {
    if (!values.length) return
    if (!hasBoxes) values = [...values, ...columns[kind].filter((key) => boxSummary.has(key))]
    setColumns((current) => ({ ...current, [kind]: values }))
    try {
      localStorage.setItem('sea.' + kind, JSON.stringify(values))
    } catch {
      // 浏览器关闭本地存储时，本次打开的页面内仍然生效。
    }
  }
  return { keys, visible, display, change }
}
