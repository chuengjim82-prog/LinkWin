import type { ResourceRow } from '@/types/Common/Resource'
import { widths } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'
import type { ServiceStatusFields } from '@/types/Base/Serv6Status'
import { useRelatedResource, useServiceText, useServiceStatusName } from '@/i18n/serviceLanguage'
import useLanguage from '@shared/i18n/useLanguage'
import { useAttachmentOptions } from '@/components/Service/useAttachmentOptions'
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
  servKindId: number
  servItemId: number
  servTypeId: number
  servAttnId: number
  attnType: string
  names?: Record<string, string | null>
  displayName?: string
} & ResourceRow &
  ServiceStatusFields

export default function Serv4ItemAttnPage() {
  const text = useServiceText()
  const statusName = useServiceStatusName()
  const { resource: attachments, definitions } = useAttachmentOptions(
    useRelatedResource('Serv4ItemAttn', definition)
  )
  const { langCode, defaultCode } = useLanguage()
  const display = (row: Serv4ItemAttn) =>
    row.names?.[langCode] ||
    row.names?.[defaultCode] ||
    row.names?.zh ||
    row.displayName ||
    row.attnType
  return (
    <ServiceItemPage<Serv4ItemAttn>
      generalLabel={text('Serv4ItemAttn.General')}
      statusName={statusName}
      label={text('Serv4ItemAttn.Label')}
      resource={attachments}
      name={display}
      widths={widths}
      details={(row) => (
        <MobileCards
          row={row}
          icon={styles.icon}
          title={display(row)}
          statusName={statusName(row)}
          attachments={attachments}
        />
      )}
      savedRow={(id, body, editing) => {
        const item = definitions?.find((row) => row.id === body.servAttnId)
        if (!item?.attnType || (body.servStatusId ?? null) !== (editing?.servStatusId ?? null))
          return undefined
        return {
          ...editing,
          ...body,
          id,
          servKindId: Number(body.servKindId),
          servItemId: Number(body.servItemId),
          servTypeId: Number(body.servTypeId),
          servAttnId: item.id,
          servStatusId: editing?.servStatusId ?? null,
          attnType: item.attnType,
          names: item.names ?? {},
          displayName: item.displayName ?? '',
          fileType: item.fileType ?? ''
        }
      }}
    />
  )
}
