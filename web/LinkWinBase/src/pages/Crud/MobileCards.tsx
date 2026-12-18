import type { ListProps } from './ResourceCrudPage'
import type { TreeRow } from './tree'
import styles from './Crud.module.css'
import { Button } from 'antd'
import { DownOutlined, RightOutlined } from '@ant-design/icons'
export default function MobileCards<E>({
  rows,
  fields,
  actions,
  expanded,
  expand,
  empty,
  selectedId,
  setSelectedId
}: ListProps<E>) {
  const open = new Set(expanded)
  function cards(nodes: TreeRow<E>[], depth: number): React.ReactNode {
    return nodes.map((node) => {
      const isOpen = open.has(node.id)
      const title = fields.find((field) => field.key !== 'id') ?? fields[0]
      return (
        <div key={node.id}>
          <article
            className={styles.mobileCard}
            data-row-key={node.id}
            data-selected={node.id === selectedId}
            style={{ marginInlineStart: Math.min(depth, 4) * 10 }}
            onClick={() => setSelectedId(node.id)}
          >
            <header>
              {!!node.children?.length && (
                <Button
                  type="text"
                  size="small"
                  aria-expanded={isOpen}
                  aria-label={isOpen ? '收起子级' : '展开子级'}
                  icon={isOpen ? <DownOutlined /> : <RightOutlined />}
                  onClick={() =>
                    expand(
                      isOpen ? expanded.filter((key) => key !== node.id) : [...expanded, node.id]
                    )
                  }
                />
              )}
              <strong>{node.kind === 'group' ? '层级异常' : title?.render(node)}</strong>
            </header>
            {node.kind === 'record' && (
              <>
                <dl>
                  {fields.map((field) =>
                    field === title ? null : (
                      <div key={field.key}>
                        <dt>{field.title}</dt>
                        <dd>{field.render(node)}</dd>
                      </div>
                    )
                  )}
                </dl>
                <footer>{actions(node)}</footer>
              </>
            )}
          </article>
          {isOpen && node.children && cards(node.children, depth + 1)}
        </div>
      )
    })
  }
  return rows.length ? <div>{cards(rows, 0)}</div> : empty
}
