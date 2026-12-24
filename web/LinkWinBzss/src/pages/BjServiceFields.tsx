import { Form, Select } from 'antd'

type Kind = { id: number; displayName: string }
export type Serv2Type = Kind & { servKindId: number; isActived: boolean }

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
  const form = Form.useFormInstance()
  const kindId = Form.useWatch('servKindId', form)
  return (
    <>
      <Form.Item
        name="servKindId"
        label="业务类型"
        extra={locked ? '已有报价明细，业务类型不可修改' : undefined}
        rules={[{ required: true, message: '请选择业务类型' }]}
      >
        <Select
          showSearch
          optionFilterProp="label"
          placeholder="请选择业务类型"
          disabled={loading || locked}
          options={kinds.map((k) => ({ value: k.id, label: k.displayName }))}
          onChange={(id) => {
            form.setFieldsValue({ servTypeId: undefined, servNameId: null })
            onKindChange?.(id)
          }}
        />
      </Form.Item>
      <Form.Item
        name="servTypeId"
        label="业务子类"
        // 显式传入空值，避免重新打开表单时选择框沿用上一次的显示值。
        getValueProps={(value?: number) => ({ value: value || null })}
      >
        <Select
          showSearch
          optionFilterProp="label"
          allowClear
          disabled={!kindId || loading}
          placeholder={kindId ? '请选择业务子类（可选）' : '请先选择业务类型'}
          options={types
            .filter((t) => t.isActived && t.servKindId === kindId)
            .map((t) => ({ value: t.id, label: t.displayName }))}
        />
      </Form.Item>
      <Form.Item
        name="servNameId"
        label="产品服务"
        rules={[{ required: true, type: 'number', min: 1, message: '请选择产品服务' }]}
        getValueProps={(value?: number) => ({ value: value || null })}
      >
        <Select
          showSearch={{ optionFilterProp: 'label' }}
          disabled={!kindId || loading}
          placeholder={kindId ? '请选择产品服务' : '请先选择业务类型'}
          options={products
            .filter((p) => p.isActived && p.servKindId === kindId)
            .map((p) => ({ value: p.id, label: p.displayName }))}
        />
      </Form.Item>
    </>
  )
}
