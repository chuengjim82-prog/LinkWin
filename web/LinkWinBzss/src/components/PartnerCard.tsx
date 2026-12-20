import type { ReactNode } from 'react'
import type { ListColumn } from '@shared/components/DataList'
import styles from './PartnerCard.module.css'
export default function PartnerCard<T extends { id: number }>({
  row,
  buttons,
  columns,
  fields,
  extra,
  meta
}: {
  row: T
  buttons: ReactNode
  columns: ListColumn<T>[]
  fields: string[]
  extra: string[]
  meta?: ReactNode
}) {
  const cell = (key: string) => columns.find((column) => column.key === key)?.render(row)
  function field(key: string) {
    const column = columns.find((c) => c.key === key)
    return (
      column && (
        <div key={key}>
          <dt>{column.title}</dt>
          <dd dir="auto">{column.render(row)}</dd>
        </div>
      )
    )
  }
  return (
    <>
      <header>
        <div>{cell('partnerName')}</div>
        {cell('isActived')}
      </header>
      <div className={styles.meta}>
        <bdi>{cell('code')}</bdi>
        {meta}
      </div>
      {fields.length > 0 && <dl>{fields.map(field)}</dl>}
      {extra.length > 0 && (
        <details onClick={(event) => event.stopPropagation()}>
          <summary>
            {extra.map((key) => columns.find((c) => c.key === key)?.title).join(' / ')}
          </summary>
          <dl>{extra.map(field)}</dl>
        </details>
      )}
      <footer>{buttons}</footer>
    </>
  )
}
