import useLanguage from '../i18n/useLanguage'
import type { ReactNode } from 'react'
import { RightOutlined } from '@ant-design/icons'
import styles from './index.module.css'
import MultiLangText from '../components/MultiLangText'
import type { Row } from './types'
export default function MobileCards({
  row,
  actions,
  appName
}: {
  row: Row
  actions: ReactNode
  appName: (id: number) => string
}) {
  const {
    reference: { text },
    rtl
  } = useLanguage()
  return (
    <>
      <div className={styles.info}>
        <MultiLangText value={row.names} mode="subtitle" empty={row.displayName} />
        <div className={styles.meta}>
          <bdi>{'kindCode' in row ? row.kindCode : row.itemCode}</bdi>
          {'appsId' in row && !!appName(row.appsId) && (
            <span className={styles.appName}>{appName(row.appsId)}</span>
          )}
          <span>
            {text('Options.sortIndex')} {row.sortIndex}
          </span>
        </div>
        {row.remark && <div className={styles.remark}>{row.remark}</div>}
      </div>
      <footer className={styles.cardFooter}>
        <div onClick={(e) => e.stopPropagation()}>{actions}</div>
        {'kindCode' in row && (
          <button className={styles.viewItems} type="button">
            {text('Options.View')} <RightOutlined rotate={rtl ? 180 : 0} />
          </button>
        )}
      </footer>
    </>
  )
}
