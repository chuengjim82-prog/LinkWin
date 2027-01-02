import { Button, Tag } from 'antd'
import type { ListColumn } from '@shared/components/DataList'
import { formatInstant } from '@shared/timeZone'
import type { Sent } from '@/types/Msg/Manage'
import type { Text } from './labels'
export function desktopColumns(
  t: Text,
  app: (id: number) => string,
  open: (row: Sent) => void
): ListColumn<Sent>[] {
  return [
    { key: 'id', title: 'ID', width: 76, render: (r) => r.id },
    {
      key: 'title',
      title: t('title'),
      width: 260,
      render: (r) => (
        <Button type="link" title={r.title} onClick={() => open(r)}>
          {r.title}
        </Button>
      )
    },
    { key: 'appsId', title: t('app'), width: 180, render: (r) => app(r.appsId) },
    { key: 'msgTypei', title: t('kind'), width: 120, render: (r) => t('type' + r.msgTypei) },
    {
      key: 'priorityi',
      title: t('priority'),
      width: 106,
      render: (r) => (
        <Tag color={r.priorityi === 3 ? 'error' : r.priorityi === 2 ? 'warning' : 'default'}>
          {t('p' + r.priorityi)}
        </Tag>
      )
    },
    { key: 'bizNo', title: t('biz'), width: 160, render: (r) => r.bizNo || '—' },
    { key: 'recipients', title: t('count'), width: 110, render: (r) => r.recipients },
    { key: 'readCount', title: t('read'), width: 96, render: (r) => r.readCount },
    { key: 'unread', title: t('unread'), width: 96, render: (r) => r.recipients - r.readCount },
    { key: 'handledCount', title: t('handled'), width: 110, render: (r) => r.handledCount },
    { key: 'sender', title: t('sender'), width: 130, render: (r) => r.sender },
    { key: 'createTime', title: t('time'), width: 184, render: (r) => formatInstant(r.createTime) }
  ]
}
