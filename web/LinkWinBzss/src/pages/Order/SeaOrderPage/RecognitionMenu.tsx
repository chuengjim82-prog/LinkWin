import { useState } from 'react'
import { Button, Dropdown } from 'antd'
import { DownOutlined } from '@ant-design/icons'
import { profiles } from '@/api/Doc/Recognition'
import type { BillSource } from '@/types/Doc/Recognition'
import useSeaText from './useSeaText'

export default function RecognitionMenu({
  source,
  run,
  disabled
}: {
  source: BillSource
  run: (code?: string) => void
  disabled: boolean
}) {
  const { tr, base } = useSeaText()
  const [items, setItems] = useState<{ key: string; label: string }[]>([])
  const [loading, setLoading] = useState(false)
  async function load() {
    setLoading(true)
    try {
      const rows = await profiles(source)
      setItems(
        rows.map((p) => ({
          key: p.profileCode,
          label: (base === 'ar' ? p.ar : base === 'en' ? p.en : p.zh) || p.zh || p.profileCode
        }))
      )
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }
  return (
    <Dropdown
      trigger={['click']}
      disabled={disabled}
      onOpenChange={(open) => {
        if (open) void load()
      }}
      menu={{
        items: [
          {
            key: '',
            label: tr('AiAutoMatch', '自动匹配识别方案', 'Automatic selection', 'اختيار تلقائي')
          },
          ...items
        ],
        onClick: ({ key }) => run(key || undefined)
      }}
    >
      <Button loading={loading} disabled={disabled}>
        {tr('AiAgain', '重新识别', 'Recognize again', 'إعادة التعرف')}
        <DownOutlined aria-hidden />
      </Button>
    </Dropdown>
  )
}
