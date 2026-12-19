import type { ReactNode } from 'react'
import MultiLangText from '@shared/components/MultiLangText'
import type { Row } from './index'
export default function MobileCards({
  row,
  actions,
  appName
}: {
  row: Row
  actions: ReactNode
  appName: (id: number) => string
}) {
  return (
    <>
      <MultiLangText value={row.names} mode="subtitle" empty={row.displayName} />
      <div>
        {'kindCode' in row ? row.kindCode + ' · ' + appName(row.appsId) : row.itemCode} · 排序{' '}
        {row.sortIndex}
      </div>
      {row.remark && <div>{row.remark}</div>}
      <div onClick={(e) => e.stopPropagation()}>{actions}</div>
    </>
  )
}
