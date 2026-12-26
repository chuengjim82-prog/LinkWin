import useLanguage from '../../i18n/useLanguage'
import { Fragment } from 'react'
import { Button } from 'antd'
import { DownOutlined, RightOutlined } from '@ant-design/icons'
import type { ListRow, ListProps } from './types'
import styles from './index.module.css'

export default function MobileCards<T extends ListRow>({
  dataSource,
  columns,
  empty,
  tree,
  selectedId,
  onSelect,
  actions,
  cardTitle,
  cardContent,
  cardLabel,
  cardClassName,
  resourceKey
}: ListProps<T>) {
  const { ui } = useLanguage()
  const open = new Set(tree?.expanded)
  const title =
    columns.find((c) => (cardTitle ? c.key === cardTitle : c.key !== 'id')) ?? columns[0]
  function cards(rows: T[], depth: number): React.ReactNode {
    return rows.map((row) => {
      const children = tree?.children(row)
      const group = tree?.groupTitle(row)
      const expanded = open.has(row.id)
      const buttons = actions?.(row, true)
      return (
        <Fragment key={row.id}>
          <article
            data-row-key={row.id}
            data-resource={resourceKey}
            aria-label={cardLabel?.(row)}
            className={[
              styles.card,
              cardContent ? (cardClassName ?? styles.custom) : styles.standard
            ]
              .filter(Boolean)
              .join(' ')}
            data-selected={selectedId === row.id}
            onClick={onSelect ? () => onSelect(row.id) : undefined}
            style={depth ? { marginInlineStart: Math.min(depth, 4) * 10 } : undefined}
          >
            {cardContent ? (
              cardContent(row, buttons)
            ) : (
              <>
                <header>
                  {tree && !!children?.length && (
                    <Button
                      type="text"
                      size="small"
                      aria-expanded={expanded}
                      aria-label={ui(
                        expanded ? 'Button.CollapseChildren' : 'Button.ExpandChildren'
                      )}
                      icon={expanded ? <DownOutlined /> : <RightOutlined />}
                      onClick={() =>
                        tree.expand(
                          expanded
                            ? tree.expanded.filter((key) => key !== row.id)
                            : [...tree.expanded, row.id]
                        )
                      }
                    />
                  )}
                  <strong>{group ?? title?.render(row)}</strong>
                </header>
                {!group && (
                  <>
                    <dl>
                      {columns.map((field) =>
                        field === title ? null : (
                          <div key={field.key}>
                            <dt>{field.title}</dt>
                            <dd>{field.render(row)}</dd>
                          </div>
                        )
                      )}
                    </dl>
                    {buttons && <footer>{buttons}</footer>}
                  </>
                )}
              </>
            )}
          </article>
          {expanded && children && cards(children, depth + 1)}
        </Fragment>
      )
    })
  }
  return dataSource.length ? <div className={styles.grid}>{cards(dataSource, 0)}</div> : empty
}
