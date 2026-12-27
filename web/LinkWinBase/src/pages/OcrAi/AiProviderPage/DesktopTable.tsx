import type { ListColumn } from '@shared/components/DataList'
import type { AiProvider } from '@/types/OcrAi/AiProvider'
import { Tag } from 'antd'
import { formatInstant } from '@shared/timeZone'
import { useAiText } from '@/components/OcrAi/useAiText'
export function useColumns(): ListColumn<AiProvider>[] {
  const { text, base } = useAiText()
  return [
    { key: 'code', title: text('providerCode'), width: 164, render: (r) => r.code ?? '—' },
    {
      key: 'zh',
      title: text('display'),
      width: 166,
      render: (r) => (base === 'ar' ? r.ar : base === 'en' ? r.en : r.zh) || r.zh
    },
    { key: 'protocol', title: text('protocol'), width: 170, render: (r) => r.protocol },
    {
      key: 'baseUrl',
      title: text('url'),
      width: 300,
      render: (r) => <span dir="ltr">{r.baseUrl}</span>
    },
    { key: 'hasKey', title: 'API Key', width: 114, render: (r) => (r.hasKey ? '••••••••' : '—') },
    { key: 'timeoutSeconds', title: text('timeout'), width: 120, render: (r) => r.timeoutSeconds },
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
