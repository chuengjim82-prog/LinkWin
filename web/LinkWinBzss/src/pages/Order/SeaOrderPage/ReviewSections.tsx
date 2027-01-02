import {
  AccountBookOutlined,
  ContainerOutlined,
  FileTextOutlined,
  HistoryOutlined,
  PaperClipOutlined,
  ProductOutlined,
  ProfileOutlined,
  WalletOutlined
} from '@ant-design/icons'
import { Empty } from 'antd'
import { fieldLabel } from '@/i18n/seaFields'
import { seaText } from '@/i18n/seaText'
import { groups } from './documentGroups'
import { format, reviewableFile, type Detail, type Row, type Options } from './model'
import editor from './Editor.module.css'
import styles from './index.module.css'

const reviewTabs = [
  ['header', 'OrderInfo', ProfileOutlined],
  ['files', 'Attachments', PaperClipOutlined],
  ['bill', 'Bill', FileTextOutlined],
  ['invoice', 'Invoice', AccountBookOutlined],
  ['boxes', 'Boxes', ContainerOutlined],
  ['goods', 'Products', ProductOutlined],
  ['costs', 'OrderCosts', WalletOutlined],
  ['events', 'History', HistoryOutlined]
] as const

export function initialSection(mode: 'review' | 'declare' | undefined, showBoxes: boolean) {
  if (mode === 'review') return 'files'
  if (mode === 'declare') return 'bill'
  return showBoxes ? 'boxes' : 'header'
}

export function reviewItems<T extends { key: string }>(
  sections: T[],
  mode: 'review' | 'declare',
  d: Detail,
  files: string
) {
  const counts: Record<string, string | number> = {
    files,
    boxes: d.boxes.length,
    goods: d.goods.length,
    costs: d.costs.length
  }
  return reviewTabs.flatMap(([key, title, Icon]) => {
    const section = sections.find((item) => item.key === key)
    if (!section) return []
    return [
      {
        ...section,
        label: (
          <span className={styles.reviewLabel}>
            <Icon aria-hidden />
            {seaText(mode === 'declare' && key === 'bill' ? 'BillTab' : title)}
            {counts[key] != null && <b> {counts[key]}</b>}
          </span>
        )
      }
    ]
  })
}

export function ReviewProgress({ files, uploaded }: { files: Row[]; uploaded: number }) {
  const rows = files.filter(reviewableFile)
  const pending = rows.filter((r) => !r.IsAudit).length
  const passed = rows.filter((r) => r.IsAudit && r.AuditResult === 1).length
  const returned = rows.length - passed - pending
  return (
    <div className={styles.progress} aria-live="polite">
      <span>
        {seaText('Uploaded')} {uploaded} / {files.length}
      </span>
      <span>
        {seaText('ReviewPassed')} <b className={passed ? styles.passed : undefined}>{passed}</b>
      </span>
      <span>
        {seaText('Pending')} <b className={pending ? styles.pending : undefined}>{pending}</b>
      </span>
      <span>
        {seaText('Returned')} <b className={returned ? styles.returned : undefined}>{returned}</b>
      </span>
    </div>
  )
}

export function ReviewDocument({
  kind,
  d,
  o
}: {
  kind: keyof typeof groups
  d: Detail
  o: Options
}) {
  const row = kind === 'create' ? d.header : d[kind]
  if (!row) return <Empty description={seaText('EmptyRecord')} />
  const sections: (readonly [Parameters<typeof seaText>[0], string, string?])[] = [...groups[kind]]
  if (kind === 'create') sections[0] = ['Booking', 'CustomerName OrderDate SaleManId OperatorId']
  if (kind === 'bill') {
    const extra =
      'ClearanceMode MasarSeenAt DeadlineAt DeclarationNo SubmittedAt ExternalRefNo SplitAt'
        .split(' ')
        .filter((k) => row[k] != null && row[k] !== '')
    if (extra.length) sections.push(['BillTab', extra.join(' ')])
  }
  const names: Record<string, string> = {
    ServTypeId: 'ServTypeName',
    ServNameId: 'ServName',
    ConsigneeId: 'ConsigneeName'
  }
  return (
    <div className={styles.readOnly}>
      {sections.map(([heading, spec, layout]) => (
        <section key={heading} className={editor.group}>
          <h3>{seaText(heading)}</h3>
          <dl className={[editor.grid, layout].join(' ')}>
            {spec.split(' ').map((k) => (
              <div key={k} className={k === 'Remark' ? editor.wide : undefined}>
                <dt>{fieldLabel(k)}</dt>
                <dd>{format(row, row[names[k]] ? names[k] : k, o, d)}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  )
}
