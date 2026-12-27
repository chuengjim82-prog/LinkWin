import type { ResourceRow } from '@/types/Common/Resource'
import { widths } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'
import { useRelatedResource, useServiceText } from '@/i18n/serviceLanguage'
import useLanguage from '@shared/i18n/useLanguage'
import { resources } from '@/resources'
import { ServiceItemPage } from '@/components/Service/ServiceItemPage'
function requireAttachments() {
  const resource = resources.find((item) => item.key === 'serv4-item-attns')
  if (!resource) throw new Error('缺少产品服务附件')
  return resource
}

const definition = requireAttachments()

export type Serv4ItemAttn = {
  id: number
  servItemId: number
  attnType: string
  names?: Record<string, string | null>
  displayName?: string
} & ResourceRow

export default function Serv4ItemAttnPage() {
  const text = useServiceText()
  const attachments = useRelatedResource('Serv4ItemAttn', definition)
  const { langCode, defaultCode } = useLanguage()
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
      widths={widths}
      details={(row) => (
        <MobileCards row={row} icon={styles.icon} title={display(row)} attachments={attachments} />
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
