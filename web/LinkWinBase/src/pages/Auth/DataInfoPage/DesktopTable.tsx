import type { referenceTexts } from '@shared/i18n/reference'
import type { DataInfoDto } from '@/types/Auth/DataInfo'

export function columns(text: ReturnType<typeof referenceTexts>['text']) {
  return [
    {
      key: 'isSystem',
      title: text('DataInfo.Source'),
      width: 108,
      render: (row: DataInfoDto) => text(row.isSystem ? 'DataInfo.System' : 'DataInfo.Custom')
    }
  ]
}
