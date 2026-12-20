import { useRelatedResource, useServiceText } from '@/i18n/serviceLanguage'
import useLanguage from '@shared/i18n/useLanguage'
import { Tag } from 'antd'
import { resources } from '@/resources'
import { ServiceItemPage } from './ServiceItemPage'
import guide from './ServicesPage.module.css'
import styles from './ServiceItemPage.module.css'
import { PaperClipOutlined } from '@ant-design/icons'
import common from './ResourcePage.module.css'
function requireAttachments() {
  const resource = resources.find((item) => item.key === 'serv4-item-attns')
  if (!resource) throw new Error('缺少产品服务附件')
  return resource
}

const definition = requireAttachments()

type Serv4ItemAttn = { id: number; servItemId: number; attnName: string } & Record<string, unknown>

export function AttnPage() {
  const text = useServiceText()
  const attachments = useRelatedResource('Serv4ItemAttn', definition)
  const { ui } = useLanguage()
  return (
    <ServiceItemPage<Serv4ItemAttn>
      label={text('Serv4ItemAttn.Label')}
      resource={attachments}
      name={(row) => row.attnName}
      details={(row) => (
        <>
          <div>
            <div className={guide.identity}>
              <PaperClipOutlined className={styles.clip} />
              <strong dir="auto">{row.attnName}</strong>
            </div>
            <Tag color="blue" className={styles.format}>
              {String(row.fileType ?? '')}
            </Tag>
          </div>
          <dl className={common.cardDetails}>
            {attachments.columns
              .filter((c) => !['attnName', 'fileType', 'sortIndex', 'remark'].includes(c.dataIndex))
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
        typeof body.attnName === 'string' && typeof body.servItemId === 'number'
          ? {
              ...editing,
              ...body,
              id,
              servItemId: body.servItemId,
              attnName: body.attnName
            }
          : undefined
      }
    />
  )
}
