import { Tag } from 'antd'
import type { ReactNode } from 'react'
import type { ParameterRow } from '@/api/parameters'
import styles from './index.module.css'
export default function MobileCards({
  row,
  app,
  actions
}: {
  row: ParameterRow
  app: string
  actions: ReactNode
}) {
  return (
    <>
      <strong>{row.paramName}</strong> {row.isSysParam && <Tag color="blue">系统内置</Tag>}
      <div>
        {app} · {row.paramCode}
      </div>
      <div className={styles.value}>{row.paramValue || '—'}</div>
      {row.remark && <div>{row.remark}</div>}
      <div className={styles.footer}>
        <span>
          {row.paramType || '—'} · 排序 {row.sortIndex}
        </span>
        {actions}
      </div>
    </>
  )
}
