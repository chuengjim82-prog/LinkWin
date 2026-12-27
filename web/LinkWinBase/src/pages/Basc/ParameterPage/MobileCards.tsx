import useLanguage from '@shared/i18n/useLanguage'
import { Tag } from 'antd'
import type { ReactNode } from 'react'
import type { ParameterRow } from '@/types/Basc/Parameter'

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
  const {
    reference: { text }
  } = useLanguage()
  return (
    <>
      <strong>{row.paramName}</strong>{' '}
      {row.isSysParam && <Tag color="blue">{text('Parameter.BuiltIn')}</Tag>}
      <div>
        {app} · <bdi>{row.paramCode}</bdi>
      </div>
      <div className={styles.value}>{row.paramValue || '—'}</div>
      {row.remark && <div>{row.remark}</div>}
      <div className={styles.footer}>
        <span>
          {row.paramType || '—'} · {text('Parameter.Sort')} {row.sortIndex}
        </span>
        {actions}
      </div>
    </>
  )
}
