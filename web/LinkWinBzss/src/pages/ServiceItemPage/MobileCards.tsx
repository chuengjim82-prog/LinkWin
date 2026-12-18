import guide from '../ServicesPage.module.css'
import type { ServiceRow, ServiceListProps } from '../ServiceItemPage'
export default function MobileCards<T extends ServiceRow>({
  rows,
  actions,
  name,
  empty,
  details
}: ServiceListProps<T> & { details: (row: T) => React.ReactNode }) {
  return rows.length ? (
    <div className={guide.grid}>
      {rows.map((row) => (
        <article key={row.id} className={guide.card} aria-label={name(row)}>
          {details(row)}
          {typeof row.remark === 'string' && row.remark && <p>{row.remark}</p>}
          <footer>
            <small>排序 {String(row.sortIndex ?? '—')}</small>
            {actions(row)}
          </footer>
        </article>
      ))}
    </div>
  ) : (
    empty
  )
}
