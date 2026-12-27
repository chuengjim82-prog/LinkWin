import type { ListColumn } from '@shared/components/DataList'
import { datePartLabel } from '@/resources/forms/Basc/Codex'
import type { CodexDto } from '@/types/Basc/Codex'
import styles from './index.module.css'

export const desktopColumns: ListColumn<CodexDto>[] = [
  { key: 'id', title: 'ID', width: 90, render: (r) => r.id },
  { key: 'code', title: '编码', render: (r) => <span className={styles.code}>{r.code}</span> },
  { key: 'name', title: '名称', render: (r) => r.name },
  { key: 'prefix', title: '前缀', width: 120, render: (r) => r.prefix },
  { key: 'datePart', title: '日期格式', width: 120, render: (r) => datePartLabel(r.datePart) },
  { key: 'numBreak', title: '分隔符', width: 100, render: (r) => r.numBreak },
  { key: 'numLength', title: '值长度', width: 100, render: (r) => r.numLength },
  { key: 'numStart', title: '开始值', width: 120, render: (r) => r.numStart },
  { key: 'numLast', title: '最后值', width: 120, render: (r) => r.numLast ?? '—' },
  { key: 'dateLast', title: '日期值', width: 130, render: (r) => r.dateLast || '—' },
  { key: 'isActived', title: '启用', width: 90, render: (r) => (r.isActived ? '是' : '否') },
  { key: 'remark', title: '备注', width: 220, render: (r) => r.remark || '—' }
]
