import type { ReactNode } from 'react'
import type { ListColumn } from '@shared/components/DataList'
import type { Entity } from '@/resources/types'
import styles from './RecordCard.module.css'

export type RecordCardProps<E extends Entity> = {
  row: E
  actions: ReactNode
  columns: ListColumn<E>[]
}
export default function RecordCard<E extends Entity>({
  row,
  actions,
  columns,
  titleKey,
  subtitleKey
}: RecordCardProps<E> & { titleKey: keyof E; subtitleKey: keyof E }) {
  const title = columns.find((c) => c.key === titleKey)
  const subtitle = columns.find((c) => c.key === subtitleKey)
  return (
    <>
      <header className={styles.heading}>
        <div>{title?.render(row)}</div>
        <bdi>{subtitle?.render(row)}</bdi>
      </header>
      <dl className={styles.details}>
        {columns
          .filter((c) => c !== title && c !== subtitle)
          .map((c) => {
            const value = c.render(row)
            if (c.key === 'remark' && !value) return null
            return (
              <div key={c.key} data-field={c.key}>
                <dt>{c.title}</dt>
                <dd>{value ?? '—'}</dd>
              </div>
            )
          })}
      </dl>
      <footer className={styles.actions}>{actions}</footer>
    </>
  )
}
