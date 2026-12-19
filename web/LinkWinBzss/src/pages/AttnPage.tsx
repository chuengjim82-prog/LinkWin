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

const attachments = requireAttachments()

type Serv4ItemAttn = { id: number; servItemId: number; fileNameCn: string } & Record<
  string,
  unknown
>

export function AttnPage() {
  return (
    <ServiceItemPage<Serv4ItemAttn>
      label="附件"
      moreFields={['neAudit', 'neExtract', 'remark']}
      resource={attachments}
      name={(row) => row.fileNameCn}
      details={(row) => (
        <>
          <div>
            <div className={guide.identity}>
              <PaperClipOutlined className={styles.clip} />
              <strong>{row.fileNameCn}</strong>
            </div>
            <Tag color="blue" className={styles.format}>
              {String(row.fileType ?? '')}
            </Tag>
          </div>
          <dl className={common.cardDetails}>
            {attachments.columns
              .filter(
                (c) => !['fileNameCn', 'fileType', 'sortIndex', 'remark'].includes(c.dataIndex)
              )
              .map(({ dataIndex, title }) => (
                <div key={dataIndex}>
                  <dt>{title}</dt>
                  <dd>
                    {typeof row[dataIndex] === 'boolean'
                      ? row[dataIndex]
                        ? '是'
                        : '否'
                      : String(row[dataIndex] ?? '—')}
                  </dd>
                </div>
              ))}
          </dl>
        </>
      )}
      savedRow={(id, body, editing) =>
        typeof body.fileNameCn === 'string' && typeof body.servItemId === 'number'
          ? {
              ...editing,
              ...body,
              id,
              servItemId: body.servItemId,
              fileNameCn: body.fileNameCn
            }
          : undefined
      }
    />
  )
}
