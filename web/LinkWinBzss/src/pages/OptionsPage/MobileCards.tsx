import guide from '../ServicesPage.module.css'
import type { OptionListProps, OptionNames } from '../OptionsPage'
function OptionMeta({ code, names }: { code: string; names: OptionNames }) {
  return (
    <div className={guide.meta}>
      <small>
        <bdi>{code}</bdi>
        {names.nameEn && (
          <>
            {' '}
            · <bdi lang="en">{names.nameEn}</bdi>
          </>
        )}
        {names.nameAr && (
          <>
            {' '}
            ·{' '}
            <bdi lang="ar" dir="rtl">
              {names.nameAr}
            </bdi>
          </>
        )}
      </small>
    </div>
  )
}

export default function MobileCards({ rows, empty, actions, itemButton }: OptionListProps) {
  return rows.length ? (
    <div className={guide.grid}>
      {rows.map((row) => {
        const category = 'kindCode' in row
        return (
          <article key={row.id} data-kind={category ? row.id : undefined} className={guide.card}>
            <div>
              <div className={guide.identity}>
                <strong>{row.nameCn}</strong>
              </div>
              {category && <small>排序 {row.sortIdx}</small>}
            </div>
            <OptionMeta code={category ? row.kindCode : row.itemCode} names={row} />
            {row.remark && <p>{row.remark}</p>}
            <footer>
              {category ? itemButton(row) : <small>排序 {row.sortIndex}</small>}
              {actions(row)}
            </footer>
          </article>
        )
      })}
    </div>
  ) : (
    empty
  )
}
