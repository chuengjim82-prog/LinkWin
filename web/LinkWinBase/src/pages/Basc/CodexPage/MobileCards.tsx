import useLanguage from '@shared/i18n/useLanguage'
import type { ReactNode } from 'react'
import { Tag } from 'antd'
import { datePartLabel } from '@/resources/forms/Basc/Codex'
import type { CodexDto } from '@/types/Basc/Codex'
import styles from './index.module.css'

export default function MobileCards({ row, actions }: { row: CodexDto; actions: ReactNode }) {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  return (
    <>
      <header>
        <strong>{row.name}</strong>
        <Tag color={row.isActived ? 'success' : 'default'}>
          {row.isActived ? ui('Button.Enable') : ui('Button.Disable')}
        </Tag>
      </header>
      <dl>
        <div>
          <dt>{text('Codex.code')}</dt>
          <dd className={styles.code}>{row.code}</dd>
        </div>
        <div>
          <dt>ID</dt>
          <dd>{row.id}</dd>
        </div>
        <div>
          <dt>{text('Codex.prefix')}</dt>
          <dd>{row.prefix}</dd>
        </div>
        <div>
          <dt>{text('Codex.datePart')}</dt>
          <dd>{datePartLabel(row.datePart, text)}</dd>
        </div>
        <div>
          <dt>{text('Codex.numBreak')}</dt>
          <dd>{row.numBreak}</dd>
        </div>
        <div>
          <dt>{text('Codex.numLength')}</dt>
          <dd>{row.numLength}</dd>
        </div>
        <div>
          <dt>{text('Codex.numStart')}</dt>
          <dd>{row.numStart}</dd>
        </div>
        <div>
          <dt>{text('Codex.numLast')}</dt>
          <dd>{row.numLast ?? '—'}</dd>
        </div>
        <div>
          <dt>{text('Codex.dateLast')}</dt>
          <dd>{row.dateLast || '—'}</dd>
        </div>
        {row.remark && (
          <div className={styles.remark}>
            <dt>{text('Codex.remark')}</dt>
            <dd>{row.remark}</dd>
          </div>
        )}
      </dl>
      <footer>{actions}</footer>
    </>
  )
}
