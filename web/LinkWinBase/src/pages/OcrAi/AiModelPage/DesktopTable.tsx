import type { ListColumn } from '@shared/components/DataList'
import type { AiModel } from '@/types/OcrAi/AiModel'
import { Tag } from 'antd'
import { formatInstant } from '@shared/timeZone'
import { useAiText } from '@/components/OcrAi/useAiText'
export function useColumns(): ListColumn<AiModel>[] {
  const { text, base } = useAiText()
  return [
    { key: 'code', title: text('code'), width: 164, render: (r) => r.code ?? '—' },
    {
      key: 'zh',
      title: text('display'),
      width: 166,
      render: (r) => (base === 'ar' ? r.ar : base === 'en' ? r.en : r.zh) || r.zh
    },
    { key: 'provider', title: text('provider'), width: 120, render: (r) => r.provider ?? '—' },
    { key: 'modelName', title: text('modelName'), width: 192, render: (r) => r.modelName ?? '—' },
    { key: 'temperature', title: text('temperature'), width: 100, render: (r) => r.temperature },
    { key: 'maxTokens', title: text('tokens'), width: 156, render: (r) => r.maxTokens },
    { key: 'currency', title: text('currency'), width: 120, render: (r) => r.currency ?? '—' },
    {
      key: 'isEnabled',
      title: text('status'),
      width: 120,
      render: (r) => (
        <Tag color={r.isEnabled ? 'success' : 'default'}>
          {text(r.isEnabled ? 'enabled' : 'disabled')}
        </Tag>
      )
    },
    {
      key: 'createTime',
      title: text('createTime'),
      width: 192,
      render: (r) => formatInstant(r.createTime)
    }
  ]
}
