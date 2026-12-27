import useLanguage from '@shared/i18n/useLanguage'
import useQuoteText from '@/i18n/useQuoteText'
import { Form, Select } from 'antd'

type Kind = { id: number; displayName: string }
import type { Serv2Type } from '@/types/Common/Quote'
export type { Serv2Type } from '@/types/Common/Quote'

export default function BjServiceFields({
  kinds,
  products,
  types,
  locked,
  loading,
  onKindChange
}: {
  kinds: Kind[]
  products: Serv2Type[]
  types: Serv2Type[]
  locked: boolean
  loading: boolean
  onKindChange?: (id: number) => void
}) {
  const text = useQuoteText()
  const { ui } = useLanguage()
  const form = Form.useFormInstance<{
    servKindId: number
    servTypeId?: number
    servNameId?: number | null
  }>()
  const kindId = Form.useWatch('servKindId', form)
  return (
    <>
      <Form.Item
        name="servKindId"
        label={text('Kind')}
        extra={locked ? text('KindLocked') : undefined}
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: text('Kind') }) }]}
      >
        <Select
          showSearch
          optionFilterProp="label"
          placeholder={ui('Form.SelectNamed', { name: text('Kind') })}
          disabled={loading || locked}
          options={kinds.map((k) => ({ value: k.id, label: k.displayName }))}
          onChange={(id: number) => {
            form.setFieldsValue({ servTypeId: undefined, servNameId: null })
            onKindChange?.(id)
          }}
        />
      </Form.Item>
      <Form.Item
        name="servTypeId"
        label={text('Type')}
        // 显式传入空值，避免重新打开表单时选择框沿用上一次的显示值。
        getValueProps={(value?: number) => ({ value: value || null })}
      >
        <Select
          showSearch
          optionFilterProp="label"
          allowClear
          disabled={!kindId || loading}
          placeholder={kindId ? text('TypeHint') : text('KindFirst')}
          options={types
            .filter((t) => t.isActived && t.servKindId === kindId)
            .map((t) => ({ value: t.id, label: t.displayName }))}
        />
      </Form.Item>
      <Form.Item
        name="servNameId"
        label={text('Product')}
        rules={[
          {
            required: true,
            type: 'number',
            min: 1,
            message: ui('Form.SelectNamed', { name: text('Product') })
          }
        ]}
        getValueProps={(value?: number) => ({ value: value || null })}
      >
        <Select
          showSearch={{ optionFilterProp: 'label' }}
          disabled={!kindId || loading}
          placeholder={
            kindId ? ui('Form.SelectNamed', { name: text('Product') }) : text('KindFirst')
          }
          options={products
            .filter((p) => p.isActived && p.servKindId === kindId)
            .map((p) => ({ value: p.id, label: p.displayName }))}
        />
      </Form.Item>
    </>
  )
}
