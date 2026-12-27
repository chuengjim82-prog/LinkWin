import useLanguage from '@shared/i18n/useLanguage'
import type { ReactNode } from 'react'
import { Tag } from 'antd'
import { datePartLabel } from '@/resources/forms/Basc/Codex'
import type { CodexDto } from '@/types/Basc/Codex'
import styles from './index.module.css'

export default function MobileCards({ row, actions }: { row: CodexDto; actions: ReactNode }) {
  const { ui } = useLanguage()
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
          <dt>编码</dt>
          <dd className={styles.code}>{row.code}</dd>
        </div>
        <div>
          <dt>ID</dt>
          <dd>{row.id}</dd>
        </div>
        <div>
          <dt>前缀</dt>
          <dd>{row.prefix}</dd>
        </div>
        <div>
          <dt>日期格式</dt>
          <dd>{datePartLabel(row.datePart)}</dd>
        </div>
        <div>
          <dt>分隔符</dt>
          <dd>{row.numBreak}</dd>
        </div>
        <div>
          <dt>值长度</dt>
          <dd>{row.numLength}</dd>
        </div>
        <div>
          <dt>开始值</dt>
          <dd>{row.numStart}</dd>
        </div>
        <div>
          <dt>最后值</dt>
          <dd>{row.numLast ?? '—'}</dd>
        </div>
        <div>
          <dt>日期值</dt>
          <dd>{row.dateLast || '—'}</dd>
        </div>
        {row.remark && (
          <div className={styles.remark}>
            <dt>备注</dt>
            <dd>{row.remark}</dd>
          </div>
        )}
      </dl>
      <footer>{actions}</footer>
    </>
  )
}
