import useLanguage from '@shared/i18n/useLanguage'
import type { ListColumn } from '@shared/components/DataList'
import { datePartLabel } from '@/resources/forms/Basc/Codex'
import type { CodexDto } from '@/types/Basc/Codex'
import styles from './index.module.css'

export function useDesktopColumns(): ListColumn<CodexDto>[] {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  return [
    { key: 'id', title: 'ID', width: 90, render: (r) => r.id },
    {
      key: 'code',
      title: text('Codex.code'),
      render: (r) => <span className={styles.code}>{r.code}</span>
    },
    { key: 'name', title: text('Codex.name'), render: (r) => r.name },
    { key: 'prefix', title: text('Codex.prefix'), width: 120, render: (r) => r.prefix },
    {
      key: 'datePart',
      title: text('Codex.datePart'),
      width: 230,
      render: (r) => datePartLabel(r.datePart, text)
    },
    { key: 'numBreak', title: text('Codex.numBreak'), width: 100, render: (r) => r.numBreak },
    { key: 'numLength', title: text('Codex.numLength'), width: 100, render: (r) => r.numLength },
    { key: 'numStart', title: text('Codex.numStart'), width: 120, render: (r) => r.numStart },
    { key: 'numLast', title: text('Codex.numLast'), width: 120, render: (r) => r.numLast ?? '—' },
    {
      key: 'dateLast',
      title: text('Codex.dateLast'),
      width: 130,
      render: (r) => r.dateLast || '—'
    },
    {
      key: 'isActived',
      title: text('Codex.isActived'),
      width: 90,
      render: (r) => ui(r.isActived ? 'Form.Yes' : 'Form.No')
    },
    { key: 'remark', title: text('Codex.remark'), width: 220, render: (r) => r.remark || '—' }
  ]
}
