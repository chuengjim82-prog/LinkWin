import { Actions } from '../CatalogControls'
import styles from '../ResourcePage.module.css'
import guide from '../ServicesPage.module.css'
import { Tag } from 'antd'
import type { CardHeader, ResourceListProps } from '../ResourcePage'
export default function MobileCards({
  resource,
  rows,
  nameFields,
  renderValue,
  empty,
  setEditing,
  afterDelete,
  header,
  parameters,
  fees
}: ResourceListProps & { header: CardHeader; parameters: boolean; fees: boolean }) {
  const details = resource.columns.filter(
    ({ dataIndex }) =>
      ![
        ...nameFields,
        header.suffix,
        header.subtitle,
        header.badge,
        'remark',
        ...(fees ? ['sortIndex'] : [])
      ].includes(dataIndex)
  )

  return rows.length ? (
    <div className={guide.grid}>
      {rows.map((row) => {
        const name =
          nameFields
            .map((field) => row[field])
            .filter(Boolean)
            .join(' / ') || '未命名' + resource.title
        const subtitle = header.subtitle && row[header.subtitle]
        const badge = header.badge && row[header.badge]
        return (
          <article key={row.id} className={guide.card} data-resource={resource.key}>
            <div className={guide.identity}>
              <div>
                <strong dir="auto">{name}</strong>
                {header.suffix && Boolean(row[header.suffix]) && (
                  <bdi className={styles.nameSuffix}>{String(row[header.suffix])}</bdi>
                )}
                {Boolean(subtitle) && <small dir="auto">{String(subtitle)}</small>}
              </div>
              {parameters ? (
                <Tag color={row.isSysParam ? 'blue' : undefined}>
                  {row.isSysParam == null
                    ? '归属未设置'
                    : row.isSysParam
                      ? '系统参数'
                      : '非系统参数'}
                </Tag>
              ) : header.badge === 'isActived' ? (
                <Tag color={badge ? 'green' : undefined}>{badge ? '已启用' : '已停用'}</Tag>
              ) : (
                Boolean(badge) && (
                  <Tag color="blue" className={styles.cardBadge}>
                    {String(badge)}
                  </Tag>
                )
              )}
            </div>
            {parameters ? (
              <div className={styles.parameterValue}>
                <span>参数值</span>
                <span>{String(row.paramValue ?? '') || '—'}</span>
              </div>
            ) : details.length ? (
              <dl className={styles.cardDetails}>
                {details.map(({ dataIndex, title }) => (
                  <div key={dataIndex}>
                    <dt>{title}</dt>
                    <dd dir="auto">
                      {row[dataIndex] == null || row[dataIndex] === ''
                        ? '—'
                        : renderValue(dataIndex, row[dataIndex])}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {Boolean(row.remark) && <p>{String(row.remark)}</p>}
            <footer className={parameters ? styles.parameterFooter : undefined}>
              {parameters && <span>类型 {String(row.paramType || '—')}</span>}
              {(parameters || fees) && <small>排序 {String(row.sortIndex ?? '—')}</small>}
              <Actions
                labels
                resource={resource}
                row={row}
                name={name}
                edit={() => setEditing(row)}
                removed={afterDelete}
              />
            </footer>
          </article>
        )
      })}
    </div>
  ) : (
    empty
  )
}
