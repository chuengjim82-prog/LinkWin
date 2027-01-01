import type { ReactNode } from 'react'
import type { Options, SeaSearch } from '@/types/Order/SeaOrder'
import type { Field, SeaRow } from './listColumns'
import { format, orderDetails } from './model'
import { boxSummary } from './listColumns'
import type { Cell } from './DesktopTable'
import useSeaText from './useSeaText'
import styles from './SeaList.module.css'

type Props = {
  row: SeaRow
  scope: SeaSearch['scope']
  options: Options
  visible: Field[]
  cell: Cell
  actions: ReactNode
}

export default function MobileCards({ row, scope, options, visible, cell, actions }: Props) {
  const { label, ui } = useSeaText()
  const hasBoxes = orderDetails(options, row.ServTypeId).box
  const byBox = scope === 'container'
  const title = byBox ? 'ContainerNo' : 'OrderNo'
  const status = byBox ? 'ContainerStatus' : 'OrderStatus'
  const stage = visible.includes('OrderStage') && format(row, 'OrderStage', options)
  const showStage =
    stage && stage !== '—' && (!visible.includes(status) || stage !== format(row, status, options))
  const fields: Field[] = byBox
    ? ['OrderNo', 'WaybillNo', 'SizeType', 'UpdateTime']
    : scope === 'order'
      ? ['WaybillNo', 'CustomsPortId', 'DeadlineAt', 'DocumentCount']
      : ['WaybillNo', 'ServName', 'ETA', 'Progress']
  const extra = visible.filter(
    (key) =>
      key !== title &&
      key !== status &&
      key !== 'CustomerName' &&
      key !== 'OrderStage' &&
      !fields.includes(key)
  )

  function values(keys: Field[]) {
    return (
      <dl>
        {keys
          .filter((key) => hasBoxes || !boxSummary.has(key))
          .map((key) => (
            <div key={key}>
              <dt>{label(key)}</dt>
              <dd>{cell(row, key)}</dd>
            </div>
          ))}
      </dl>
    )
  }

  return (
    <>
      <header>
        {visible.includes(title) ? cell(row, title) : <strong>ID {row.id}</strong>}
        <span className={styles.cardStatus}>
          {showStage && <span>{stage}</span>}
          {visible.includes(status) && cell(row, status)}
        </span>
      </header>
      {visible.includes('CustomerName') && (
        <div className={styles.customer}>{cell(row, 'CustomerName')}</div>
      )}
      {values(fields.filter((key) => visible.includes(key)))}
      <footer>
        {!!extra.length && (
          <details>
            <summary>{ui('Button.More')}</summary>
            {values(extra)}
          </details>
        )}
        <div className={styles.rowActions}>{actions}</div>
      </footer>
    </>
  )
}
