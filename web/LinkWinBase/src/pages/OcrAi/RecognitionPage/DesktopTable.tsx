import type { ListColumn } from '@shared/components/DataList'
import type { Recognition } from '@/types/OcrAi/Recognition'
import { Tag } from 'antd'
import { formatInstant } from '@shared/timeZone'
import { useAiText } from '@/components/OcrAi/useAiText'
export function useColumns(): ListColumn<Recognition>[] {
  const { text, statuses } = useAiText()
  return [
    { key: 'id', title: text('recognitionId'), width: 120, render: (r) => r.id ?? '—' },
    { key: 'appId', title: text('appId'), width: 120, render: (r) => r.appId ?? '—' },
    {
      key: 'sourceType',
      title: text('sourceType'),
      width: 120,
      render: (r) => r.sourceType ?? '—'
    },
    {
      key: 'businessId',
      title: text('businessId'),
      width: 120,
      render: (r) => r.businessId ?? '—'
    },
    { key: 'attnType', title: text('attnType'), width: 120, render: (r) => r.attnType ?? '—' },
    {
      key: 'statusi',
      title: text('status'),
      width: 120,
      render: (r) => (
        <Tag
          color={
            r.invalidatedAt
              ? 'default'
              : (['default', 'processing', 'success', 'error', 'success'][r.statusi] ?? 'default')
          }
        >
          {r.invalidatedAt ? text('invalid') : statuses[r.statusi]}
        </Tag>
      )
    },
    { key: 'modelName', title: text('modelName'), width: 192, render: (r) => r.modelName ?? '—' },
    {
      key: 'attemptCount',
      title: text('attemptCount'),
      width: 120,
      render: (r) => r.attemptCount ?? '—'
    },
    {
      key: 'creatorNic',
      title: text('creatorNic'),
      width: 120,
      render: (r) => r.creatorNic ?? '—'
    },
    {
      key: 'createTime',
      title: text('createTime'),
      width: 192,
      render: (r) => formatInstant(r.createTime)
    },
    { key: 'errorCode', title: text('errorCode'), width: 192, render: (r) => r.errorCode ?? '—' }
  ]
}
