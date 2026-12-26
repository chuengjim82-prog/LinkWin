import { useRelatedResource, useServiceText } from '@/i18n/serviceLanguage'
import useLanguage from '@shared/i18n/useLanguage'
import { Tag } from 'antd'
import { resources } from '@/resources'
import { ServiceItemPage } from '@/components/Service/ServiceItemPage'
import guide from '@/components/Service/ServicesPage.module.css'
import styles from '@/components/Service/ServiceItemPage.module.css'
import { PaperClipOutlined } from '@ant-design/icons'
import common from '@/components/Resource/ResourcePage.module.css'
function requireAttachments() {
  const resource = resources.find((item) => item.key === 'serv4-item-attns')
  if (!resource) throw new Error('缺少产品服务附件')
  return resource
}

const definition = requireAttachments()

type Serv4ItemAttn = {
  id: number
  servItemId: number
  attnType: string
  names?: Record<string, string | null>
  displayName?: string
} & Record<string, unknown>

export default function AttnPage() {
  const text = useServiceText()
  const attachments = useRelatedResource('Serv4ItemAttn', definition)
  const { ui, langCode, defaultCode } = useLanguage()
  const display = (row: Serv4ItemAttn) =>
    row.names?.[langCode] ||
    row.names?.[defaultCode] ||
    row.names?.zh ||
    row.displayName ||
    row.attnType
  return (
    <ServiceItemPage<Serv4ItemAttn>
      label={text('Serv4ItemAttn.Label')}
      resource={attachments}
      name={display}
      details={(row) => (
        <>
          <div>
            <div className={guide.identity}>
              <PaperClipOutlined className={styles.clip} />
              <strong dir="auto">{display(row)}</strong>
            </div>
            <Tag color="blue" className={styles.format}>
              {String(row.fileType ?? '')}
            </Tag>
          </div>
          <dl className={common.cardDetails}>
            {attachments.columns
              .filter((c) => !['names', 'fileType', 'sortIndex', 'remark'].includes(c.dataIndex))
              .map(({ dataIndex, title }) => (
                <div key={dataIndex}>
                  <dt>{title}</dt>
                  <dd>
                    {typeof row[dataIndex] === 'boolean'
                      ? row[dataIndex]
                        ? ui('Form.Yes')
                        : ui('Form.No')
                      : String(row[dataIndex] ?? '—')}
                  </dd>
                </div>
              ))}
          </dl>
        </>
      )}
      savedRow={(id, body, editing) =>
        typeof body.attnType === 'string' &&
        typeof body.servItemId === 'number' &&
        body.names &&
        typeof body.names === 'object' &&
        !Array.isArray(body.names)
          ? {
              ...editing,
              ...body,
              id,
              servItemId: body.servItemId,
              attnType: body.attnType,
              names: body.names
            }
          : undefined
      }
    />
  )
}
