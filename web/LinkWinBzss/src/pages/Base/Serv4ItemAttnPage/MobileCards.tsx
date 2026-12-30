import type { Serv4ItemAttn } from './index'
import { Tag } from 'antd'
import guide from '@/components/Service/ServicesPage.module.css'
import styles from '@/components/Service/ServiceItemPage.module.css'
import { PaperClipOutlined } from '@ant-design/icons'
import useLanguage from '@shared/i18n/useLanguage'
import common from '@/components/Resource/ResourcePage.module.css'
import type { ResourceDef } from '@/resources'
export default function MobileCards({
  row,
  title,
  statusName,
  icon,
  attachments
}: {
  row: Serv4ItemAttn
  title: string
  statusName: string
  icon: string | undefined
  attachments: ResourceDef
}) {
  const { ui } = useLanguage()
  return (
    <>
      <div>
        <div className={guide.identity}>
          <PaperClipOutlined className={icon} />
          <strong dir="auto">{title}</strong>
        </div>
        <Tag color="blue" className={styles.format}>
          {typeof row.fileType === 'string' ? row.fileType : ''}
        </Tag>
      </div>
      <dl className={common.cardDetails}>
        {attachments.columns
          .filter((c) => !['names', 'fileType', 'sortIndex', 'remark'].includes(c.dataIndex))
          .map(({ dataIndex, title }) => (
            <div key={dataIndex}>
              <dt>{title}</dt>
              <dd>
                {dataIndex === 'servTypeId' ? (
                  (attachments.fields
                    .find((f) => f.name === 'servTypeId')
                    ?.options?.find((o) => o.value === row.servTypeId)?.label ?? '—')
                ) : dataIndex === 'servStatusId' ? (
                  <bdi>{statusName}</bdi>
                ) : typeof row[dataIndex] === 'boolean' ? (
                  row[dataIndex] ? (
                    ui('Form.Yes')
                  ) : (
                    ui('Form.No')
                  )
                ) : typeof row[dataIndex] === 'number' || typeof row[dataIndex] === 'string' ? (
                  row[dataIndex]
                ) : (
                  '—'
                )}
              </dd>
            </div>
          ))}
      </dl>
    </>
  )
}
