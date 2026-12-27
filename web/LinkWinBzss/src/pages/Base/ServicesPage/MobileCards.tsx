import type { ReactNode } from 'react'
import MultiLangText from '@shared/components/MultiLangText'
import type { CatalogRow } from './catalog'
import { ServiceStatus } from './Controls'
import guide from '@/components/Service/ServicesPage.module.css'

export default function MobileCards({
  row,
  buttons,
  usage
}: {
  row: CatalogRow
  buttons: ReactNode
  usage: ReactNode
}) {
  const detail = row.code
  return (
    <>
      <div>
        <div className={guide.identity}>
          <MultiLangText value={row.names} mode="subtitle" />
          {usage}
        </div>
        <ServiceStatus active={!!row.isActived} />
      </div>
      <div className={guide.meta}>
        <small title={detail}>{detail}</small>
      </div>
      {typeof row.remark === 'string' && row.remark && <p>{row.remark}</p>}
      {buttons}
    </>
  )
}
