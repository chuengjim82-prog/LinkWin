import BjFeeFields from '@/components/BjFeeFields'
import BjFeePicker from '@/components/BjFeePicker'
import type { FeeScope } from '@/components/useQuoteFees'
import type { ItemValues } from '@/types/bjItems'
import ContinueAdding from '@shared/components/ContinueAdding'
import { useState, type ReactNode } from 'react'
import { Form, Input, InputNumber, Select, Switch } from 'antd'
import EditorDrawer from '@shared/components/EditorDrawer'
import editor from '@shared/components/EditorDrawer.module.css'
import view from './CgBjTemplatePage.module.css'

export type { ItemValues }

const emptyItem = {
  isPayOn: false,
  begQty: 0,
  endQty: 0,
  price: 0,
  currency: 0,
  withTax: false,
  taxRate: 0,
  remark: ''
}

type Option = { id: number; displayName: string }
type Options = FeeScope & { productOptions: Option[] }
function BjItemFields({ productOptions, current, ...scope }: Options & { current: number }) {
  return (
    <>
      <Form.Item
        label="产品服务"
        name="servNameId"
        rules={[{ required: true, message: '请选择产品服务' }]}
      >
        <Select
          placeholder="请选择产品服务"
          options={productOptions.map((item) => ({ value: item.id, label: item.displayName }))}
          showSearch
          optionFilterProp="label"
        />
      </Form.Item>
      <BjFeeFields {...scope} current={current} />
      <Form.Item className={editor.toggle} label="代缴" name="isPayOn" valuePropName="checked">
        <Switch checkedChildren="是" unCheckedChildren="否" />
      </Form.Item>
      <h2 className={view.group}>计价与税费</h2>
      <Form.Item
        label="单位"
        name="unit"
        rules={[{ required: true, whitespace: true, message: '请输入单位' }]}
      >
        <Input maxLength={50} placeholder="例如：票、车、箱" />
      </Form.Item>
      <Form.Item label="数量从" name="begQty" rules={[{ required: true, message: '请填写数量从' }]}>
        <InputNumber style={{ width: '100%' }} inputMode="numeric" precision={0} />
      </Form.Item>
      <Form.Item label="数量至" name="endQty" rules={[{ required: true, message: '请填写数量至' }]}>
        <InputNumber style={{ width: '100%' }} inputMode="numeric" precision={0} />
      </Form.Item>
      <Form.Item label="单价" name="price" rules={[{ required: true, message: '请填写单价' }]}>
        <InputNumber style={{ width: '100%' }} inputMode="decimal" precision={3} />
      </Form.Item>
      <Form.Item label="币种" name="currency" rules={[{ required: true, message: '请填写币种' }]}>
        <InputNumber style={{ width: '100%' }} inputMode="decimal" precision={3} />
      </Form.Item>
      <Form.Item label="税率" name="taxRate" rules={[{ required: true, message: '请填写税率' }]}>
        <InputNumber style={{ width: '100%' }} inputMode="decimal" precision={3} />
      </Form.Item>
      <Form.Item className={editor.toggle} label="含税" name="withTax" valuePropName="checked">
        <Switch checkedChildren="是" unCheckedChildren="否" />
      </Form.Item>
      <Form.Item label="备注" name="remark">
        <Input.TextArea
          maxLength={255}
          autoSize={{ minRows: 3, maxRows: 6 }}
          showCount
          placeholder="可选，填写计价说明"
        />
      </Form.Item>
    </>
  )
}

type Props = Options & {
  row?: ItemValues
  optionsNotice?: ReactNode
  back: () => void
  kindName?: string | number
  name: string
  saving: boolean
  continuing: boolean
  onFinish: (values: ItemValues[], keepAdding: boolean) => Promise<void>
}

export function BjItemSheet({
  continuing,
  optionsNotice,
  row,
  back,
  kindName,
  name,
  saving,
  onFinish,
  ...options
}: Props) {
  const [keepAdding, setKeepAdding] = useState(continuing)
  const [form] = Form.useForm<ItemValues>()
  if (!row)
    return (
      <BjFeePicker
        scope={options}
        optionsNotice={optionsNotice}
        products={options.productOptions}
        saving={saving}
        onCancel={back}
        onConfirm={(items, servNameId) => {
          void onFinish(
            items.map(({ value: feeItemId, unit }) => ({
              ...emptyItem,
              servNameId,
              feeItemId,
              unit
            })),
            false
          )
        }}
      />
    )
  const formId = 'quote-item-form'
  return (
    <EditorDrawer
      title="编辑报价明细"
      saving={saving}
      onCancel={back}
      footerStart={
        <ContinueAdding checked={keepAdding} onChange={setKeepAdding} disabled={saving} />
      }
      formId={formId}
    >
      <Form<ItemValues>
        id={formId}
        form={form}
        className={editor.fields}
        layout="vertical"
        initialValues={row}
        disabled={saving}
        scrollToFirstError={{ focus: true, block: 'center' }}
        onFinish={(values) => void onFinish([values], keepAdding)}
      >
        {optionsNotice}
        <div className={view.source}>
          <span>{kindName}</span>
          <strong>{name}</strong>
        </div>
        <h2 className={view.group}>服务与费用</h2>
        <BjItemFields {...options} current={row.feeItemId} />
      </Form>
    </EditorDrawer>
  )
}
