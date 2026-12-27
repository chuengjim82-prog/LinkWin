import type { ReactNode } from 'react'
import { Tag } from 'antd'
import useLanguage from '@shared/i18n/useLanguage'
import styles from './index.module.css'
import type { Row } from './types'

export default function MobileCards({
  row,
  letter,
  actions
}: {
  row: Row
  letter: ReactNode
  actions: ReactNode
}) {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  return (
    <>
      <header>
        <strong dir="auto">{row.authzNo}</strong>
        <Tag color={row.isActived ? 'green' : undefined}>
          {ui(row.isActived ? 'Form.Enabled' : 'Form.Disabled')}
        </Tag>
      </header>
      <dl>
        <div className={styles.wide}>
          <dt>{text('ConsigneeNo.Consignee')}</dt>
          <dd dir="auto">{row.consigneeName || '—'}</dd>
        </div>
        <div className={styles.wide}>
          <dt>{text('ConsigneeNo.CustPort')}</dt>
          <dd dir="auto">{row.custPortName || '—'}</dd>
        </div>
        <div>
          <dt>{text('ConsigneeNo.AuthzType')}</dt>
          <dd>{row.authzTypes}</dd>
        </div>
        <div>
          <dt>{text('ConsigneeNo.AuthzExp')}</dt>
          <dd>{row.authzExps}</dd>
        </div>
        <div className={styles.wide}>
          <dt>{text('ConsigneeNo.ValidPeriod')}</dt>
          <dd>
            <bdi dir="ltr">{row.begDate?.slice(0, 10)}</bdi> {text('ConsigneeNo.To')}{' '}
            <bdi dir="ltr">{row.endDate?.slice(0, 10)}</bdi>
          </dd>
        </div>
        {row.remark && (
          <div className={styles.wide}>
            <dt>{text('ConsigneeNo.Remark')}</dt>
            <dd dir="auto">{row.remark}</dd>
          </div>
        )}
      </dl>
      <div className={styles.letter}>
        <span>{text('ConsigneeNo.Letter')}</span>
        {letter}
      </div>
      <footer>{actions}</footer>
    </>
  )
}
