import type { ListColumn } from '@shared/components/DataList'
import type { Profile } from '@/types/OcrAi/Profile'
import { Tag } from 'antd'
import { useAiText } from '@/components/OcrAi/useAiText'
export function useColumns(): ListColumn<Profile>[] {
  const { text, base } = useAiText()
  return [
    {
      key: 'zh',
      title: text('profileName'),
      width: 194,
      render: (r) => (base === 'en' ? r.en : base === 'ar' ? r.ar : r.zh) || r.zh
    },
    { key: 'profileCode', title: text('profileCode'), width: 160, render: (r) => r.profileCode },
    { key: 'ocrAction', title: text('ocrAction'), width: 138, render: (r) => r.ocrAction },
    {
      key: 'actionCode',
      title: text('actionCode'),
      width: 124,
      render: (r) => r.actionCode || '—'
    },
    { key: 'modelCode', title: text('code'), width: 150, render: (r) => r.modelCode },
    {
      key: 'priority',
      title: text('priority'),
      width: 105,
      render: (r) => (r.isDefault ? text('isDefault') : r.priority)
    },
    { key: 'version', title: text('version'), width: 84, render: (r) => 'V' + r.version },
    {
      key: 'isActive',
      title: text('status'),
      width: 120,
      render: (r) => (
        <Tag color={r.pendingReview ? 'warning' : r.isActive ? 'success' : 'default'}>
          {text(r.pendingReview ? 'pendingReview' : r.isActive ? 'enabled' : 'disabled')}
        </Tag>
      )
    }
  ]
}
