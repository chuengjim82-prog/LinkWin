import type useLanguage from '../i18n/useLanguage'
import { useLayoutEffect, useState } from 'react'
import { Tooltip } from 'antd'
import MultiLangText from '../components/MultiLangText'
import type { ListColumn } from '../components/DataList'
import type { Row } from './types'
import styles from './index.module.css'

export function usePanelWidth() {
  const [panel, ref] = useState<HTMLElement | null>(null)
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    if (!panel) return
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setWidth(Math.floor(entry.contentRect.width))
    })
    observer.observe(panel)
    return () => observer.disconnect()
  }, [panel])
  return { ref, width }
}

export function desktopColumns(
  kind: boolean,
  appName: (id: number) => string,
  text: ReturnType<typeof useLanguage>['reference']['text'],
  width: number
): ListColumn<Row>[] {
  const separateCode = width >= 456
  const showApp = kind && width >= 560 && !!appName(0)
  const code = (row: Row) => ('kindCode' in row ? row.kindCode : row.itemCode)
  const columns: ListColumn<Row>[] = [
    {
      key: 'id',
      title: 'ID',
      width: 48,
      render: (r) => <span className={styles.muted}>{r.id}</span>
    },
    {
      key: 'names',
      title: text(kind ? 'Options.KindName' : 'Options.ItemName'),
      render: (r) => (
        <Tooltip
          placement="topLeft"
          mouseEnterDelay={0.45}
          title={
            <>
              <MultiLangText value={r.names} mode="all" empty={r.displayName} />
              <div>
                {code(r)} · {text('Options.sortIndex')} {r.sortIndex}
              </div>
              {'appsId' in r && !!appName(r.appsId) && <div>{appName(r.appsId)}</div>}
              {r.remark && <div>{r.remark}</div>}
            </>
          }
        >
          <div className={styles.name}>
            <MultiLangText
              value={r.names}
              mode={separateCode ? 'subtitle' : 'current'}
              empty={r.displayName}
            />
            {!separateCode && (
              <small>
                {code(r)}
                {'appsId' in r && !!appName(r.appsId) && ' · ' + appName(r.appsId)}
              </small>
            )}
          </div>
        </Tooltip>
      )
    }
  ]
  if (separateCode)
    columns.push({
      key: 'code',
      title: text('Options.Code'),
      width: width >= 620 ? 144 : 110,
      render: (r) => <span title={code(r)}>{code(r)}</span>
    })
  if (showApp)
    columns.push({
      key: 'appsId',
      title: text('Options.App'),
      width: 100,
      render: (r) => ('appsId' in r ? appName(r.appsId) : null)
    })
  if (width >= 380)
    columns.push({
      key: 'sortIndex',
      title: text('Options.sortIndex'),
      width: 60,
      render: (r) => r.sortIndex
    })
  if (width >= (kind ? 780 : 680))
    columns.push({
      key: 'remark',
      title: text('Options.remark'),
      width: 140,
      render: (r) => r.remark
    })
  return columns
}
