import type { ReactNode } from 'react'
import type { Sent } from '@/types/Msg/Manage'
import { formatInstant } from '@shared/timeZone'
import { useText } from './labels'
export default function MobileCards({
  row,
  app,
  actions
}: {
  row: Sent
  app: string
  actions: ReactNode
}) {
  const t = useText()
  return (
    <>
      <strong>
        #{row.id} · {row.title}
      </strong>
      <div>
        {app} · {t('type' + row.msgTypei)} · {t('p' + row.priorityi)}
      </div>
      <div>
        {t('read')} {row.readCount}/{row.recipients} · {t('unread')}{' '}
        {row.recipients - row.readCount} · {t('handled')} {row.handledCount}
      </div>
      <div>
        {row.bizNo} {row.sender} · {formatInstant(row.createTime)}
      </div>
      {actions}
    </>
  )
}
