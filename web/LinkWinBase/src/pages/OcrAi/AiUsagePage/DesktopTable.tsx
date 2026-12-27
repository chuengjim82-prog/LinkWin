import type { ListColumn } from '@shared/components/DataList'
import type { AiUsage } from '@/types/OcrAi/AiUsage'
import { Tag } from 'antd'
import { formatInstant } from '@shared/timeZone'
import { useAiText, amount } from '@/components/OcrAi/useAiText'
export function useColumns(): ListColumn<AiUsage>[] {
  const { text } = useAiText()
  return [
    {
      key: 'recognitionId',
      title: text('recognitionId'),
      width: 120,
      render: (r) => r.recognitionId ?? '—'
    },
    { key: 'appId', title: text('appId'), width: 120, render: (r) => r.appId ?? '—' },
    { key: 'modelName', title: text('modelName'), width: 192, render: (r) => r.modelName ?? '—' },
    { key: 'attnType', title: text('attnType'), width: 120, render: (r) => r.attnType ?? '—' },
    {
      key: 'totalAmount',
      title: text('totalAmount'),
      width: 164,
      align: 'right',
      render: (r) => (
        <bdi>
          {amount(r.totalAmount)} {r.currency}
        </bdi>
      )
    },
    {
      key: 'isSuccess',
      title: text('status'),
      width: 120,
      render: (r) => (
        <Tag color={r.isSuccess == null ? 'default' : r.isSuccess ? 'success' : 'error'}>
          {text(r.isSuccess == null ? 'pending' : r.isSuccess ? 'ok' : 'failed')}
        </Tag>
      )
    },
    {
      key: 'totalTokens',
      title: text('totalTokens'),
      width: 120,
      align: 'right',
      render: (r) => r.totalTokens ?? '—'
    },
    {
      key: 'inputTokens',
      title: text('inputTokens'),
      width: 120,
      align: 'right',
      render: (r) => r.inputTokens ?? '—'
    },
    {
      key: 'outputTokens',
      title: text('outputTokens'),
      width: 120,
      align: 'right',
      render: (r) => r.outputTokens ?? '—'
    },
    {
      key: 'inputPrice',
      title: text('inputPrice'),
      width: 164,
      align: 'right',
      render: (r) => amount(r.inputPrice)
    },
    {
      key: 'outputPrice',
      title: text('outputPrice'),
      width: 164,
      align: 'right',
      render: (r) => amount(r.outputPrice)
    },
    { key: 'currency', title: text('currency'), width: 120, render: (r) => r.currency ?? '—' },
    {
      key: 'durationMs',
      title: text('durationMs'),
      width: 120,
      align: 'right',
      render: (r) => r.durationMs ?? '—'
    },
    { key: 'attemptNo', title: text('attemptNo'), width: 120, render: (r) => r.attemptNo ?? '—' },
    {
      key: 'createTime',
      title: text('createTime'),
      width: 192,
      render: (r) => formatInstant(r.createTime)
    },
    { key: 'errorCode', title: text('errorCode'), width: 192, render: (r) => r.errorCode ?? '—' }
  ]
}
