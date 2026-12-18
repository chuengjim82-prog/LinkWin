import guide from '../ServicesPage.module.css'
import type { CatalogListProps, CatalogRow } from '../ServicesPage'
function metadata(row: CatalogRow) {
  const detail = row.code + (row.nameEn ? ' · ' + row.nameEn : '')
  return (
    <div className={guide.meta}>
      <small title={detail}>{detail}</small>
    </div>
  )
}
export default function MobileCards({
  rows,
  product,
  actions,
  usage,
  serviceStatus,
  empty
}: CatalogListProps) {
  return rows.length ? (
    <div className={guide.grid}>
      {rows.map((row) => (
        <article key={row.id} className={guide.card}>
          <div>
            <div className={guide.identity}>
              <strong>{row.nameCn}</strong>
              {product && usage(row)}
            </div>
            {serviceStatus(!!row.isActived)}
          </div>
          {metadata(row)}
          {!!row.remark && <p>{String(row.remark)}</p>}
          {actions(row)}
        </article>
      ))}
    </div>
  ) : (
    empty
  )
}
