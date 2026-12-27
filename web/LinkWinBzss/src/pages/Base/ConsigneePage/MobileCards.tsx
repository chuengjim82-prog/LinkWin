import { partnerNames } from '@/components/partnerNames'
import { useId, useState, type ReactNode } from 'react'
import { Tag } from 'antd'
import { DownOutlined, PaperClipOutlined } from '@ant-design/icons'
import type { ListColumn } from '@shared/components/DataList'
import useLanguage from '@shared/i18n/useLanguage'
import type { ResourceRow } from '@/components/Resource/ResourcePage'
import { readConsigneeFiles } from './ConsigneeFiles'
import styles from './index.module.css'

export default function ConsigneeMobileCard({
  row,
  buttons,
  columns
}: {
  row: ResourceRow
  buttons: ReactNode
  columns: ListColumn<ResourceRow>[]
}) {
  const { ui, base } = useLanguage()
  const [expanded, setExpanded] = useState(false)
  const filesId = useId()
  const text = (key: string) => {
    const value = row[key]
    return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : ''
  }
  const [name, secondary] = partnerNames({ nameEn: row.nameEn, nameLc: row.nameLc }, base)
  const files = readConsigneeFiles(row.files)
  const uploaded = files.filter((file) => (file.formFileId ?? 0) > 0).length
  const extra = columns.find((column) => column.key === 'extra')
  const hasFiles = extra && files.length > 0
  const details = columns.filter(
    ({ key }) => ['custRegNo', 'custVatNo', 'countryId', 'remark'].includes(key) && text(key)
  )
  return (
    <section className={styles.content}>
      <header>
        <div>
          <div className={styles.title}>
            <strong dir="auto">{name || text('code')}</strong>
            {name && text('code') && <bdi className={styles.code}>{text('code')}</bdi>}
          </div>
          {secondary && <div dir="auto">{secondary}</div>}
        </div>
        <Tag color={row.isActived ? 'green' : undefined}>
          {ui(row.isActived ? 'Form.Enabled' : 'Form.Disabled')}
        </Tag>
      </header>
      {details.length > 0 && (
        <dl>
          {details.map(({ key, title, render }) => (
            <div
              key={key}
              className={['countryId', 'remark'].includes(key) ? styles.wide : undefined}
            >
              <dt>{title}</dt>
              <dd dir="auto">{render(row)}</dd>
            </div>
          ))}
        </dl>
      )}
      <footer>
        {hasFiles && (
          <button
            type="button"
            className={styles.caption}
            aria-expanded={expanded}
            aria-controls={filesId}
            onClick={(event) => {
              event.stopPropagation()
              setExpanded((open) => !open)
            }}
          >
            <PaperClipOutlined aria-hidden />
            {extra.title}
            <bdi>
              {uploaded} / {files.length}
            </bdi>
            <DownOutlined aria-hidden className={styles.arrow} />
          </button>
        )}
        {buttons}
      </footer>
      {hasFiles && (
        <div id={filesId} className={styles.files} hidden={!expanded}>
          {extra.render(row)}
        </div>
      )}
    </section>
  )
}
