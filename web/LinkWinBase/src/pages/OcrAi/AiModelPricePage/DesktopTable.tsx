import type { ListColumn } from '@shared/components/DataList'
import type { AiModelPrice } from '@/types/OcrAi/AiModelPrice'

import { useAiText, amount } from '@/components/OcrAi/useAiText'
export function useColumns(): ListColumn<AiModelPrice>[] {
  const { text } = useAiText()
  return [
    { key: 'modelName', title: text('modelName'), width: 192, render: (r) => r.modelName ?? '—' },
    { key: 'provider', title: text('provider'), width: 120, render: (r) => r.provider ?? '—' },
    {
      key: 'maxInputTokens',
      title: text('maxInputTokens'),
      width: 164,
      align: 'right',
      render: (r) => r.maxInputTokens ?? '—'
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
    { key: 'currency', title: text('currency'), width: 120, render: (r) => r.currency ?? '—' }
  ]
}
