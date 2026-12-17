import { Form, Input, InputNumber, Select, Switch } from 'antd'
import BjCreatePage from './BjCreatePage'
import create from './BjCreatePage.module.css'
import styles from './BjTemplatePage.module.css'
import view from './CgBjTemplatePage.module.css'

export type ItemValues = {
  servTypeId?: number
  servNameId?: number
  feeItemId?: number
  isPayOn: boolean
  begQty: number
  endQty: number
  price: number
  currency: number
  unit: string
  withTax: boolean
  taxRate: number
  remark?: string
}

const emptyItem: ItemValues = {
  isPayOn: false,
  begQty: 0,
  endQty: 0,
  price: 0,
  currency: 0,
  unit: '',
  withTax: false,
  taxRate: 0,
  remark: ''
}

type Option = { id: number; nameCn: string }
type Options = { typeOptions: Option[]; productOptions: Option[]; fees: Option[] }
export function BjItemFields({
  typeOptions,
  productOptions,
  fees,
  addingItem = false
}: Options & { addingItem?: boolean }) {
  return (
    <>
      <Form.Item
        label="业务子类型"
        name="servTypeId"
        rules={[{ required: true, message: '请选择业务子类型' }]}
      >
        <Select
          placeholder="请选择业务子类型"
          options={typeOptions.map((item) => ({ value: item.id, label: item.nameCn }))}
          showSearch
          optionFilterProp="label"
        />
      </Form.Item>
      <Form.Item
        label="产品服务"
        name="servNameId"
        rules={[{ required: true, message: '请选择产品服务' }]}
      >
        <Select
          placeholder="请选择产品服务"
          options={productOptions.map((item) => ({ value: item.id, label: item.nameCn }))}
          showSearch
          optionFilterProp="label"
        />
      </Form.Item>
      <Form.Item
        label="费用项目"
        name="feeItemId"
        rules={[{ required: true, message: '请选择费用项目' }]}
      >
        <Select
          placeholder="请选择费用项目"
          options={fees.map((item) => ({ value: item.id, label: item.nameCn }))}
          showSearch
          optionFilterProp="label"
        />
      </Form.Item>
      <Form.Item
        className={addingItem ? create.toggle : undefined}
        label="代缴"
        name="isPayOn"
        valuePropName="checked"
      >
        <Switch
          checkedChildren={addingItem ? '是' : undefined}
          unCheckedChildren={addingItem ? '否' : undefined}
        />
      </Form.Item>
      {addingItem && <h2 className={view.group}>计价与税费</h2>}
      <Form.Item
        label="单位"
        name="unit"
        rules={[{ required: true, whitespace: true, message: '请输入单位' }]}
      >
        <Input maxLength={50} placeholder="例如：票、车、箱" />
      </Form.Item>
      <Form.Item
        label="数量从"
        name="begQty"
        rules={addingItem ? [{ required: true, message: '请填写数量从' }] : undefined}
      >
        <InputNumber style={{ width: '100%' }} inputMode="numeric" precision={0} />
      </Form.Item>
      <Form.Item
        label="数量至"
        name="endQty"
        rules={addingItem ? [{ required: true, message: '请填写数量至' }] : undefined}
      >
        <InputNumber style={{ width: '100%' }} inputMode="numeric" precision={0} />
      </Form.Item>
      <Form.Item
        label="单价"
        name="price"
        rules={addingItem ? [{ required: true, message: '请填写单价' }] : undefined}
      >
        <InputNumber style={{ width: '100%' }} inputMode="decimal" precision={3} />
      </Form.Item>
      <Form.Item
        label="币种"
        name="currency"
        rules={addingItem ? [{ required: true, message: '请填写币种' }] : undefined}
      >
        <InputNumber style={{ width: '100%' }} inputMode="decimal" precision={3} />
      </Form.Item>
      <Form.Item
        label="税率"
        name="taxRate"
        rules={addingItem ? [{ required: true, message: '请填写税率' }] : undefined}
      >
        <InputNumber style={{ width: '100%' }} inputMode="decimal" precision={3} />
      </Form.Item>
      <Form.Item
        className={addingItem ? create.toggle : undefined}
        label="含税"
        name="withTax"
        valuePropName="checked"
      >
        <Switch
          checkedChildren={addingItem ? '是' : undefined}
          unCheckedChildren={addingItem ? '否' : undefined}
        />
      </Form.Item>
      <Form.Item className={styles.wide} label="备注" name="remark">
        <Input.TextArea
          rows={2}
          maxLength={255}
          autoSize={addingItem ? { minRows: 3, maxRows: 6 } : false}
          showCount={addingItem}
          placeholder="可选，填写计价说明"
        />
      </Form.Item>
    </>
  )
}

type CreateProps = Options & {
  path: string
  purchase: boolean
  template: boolean
  kindName?: string | number
  name: string
  saving: boolean
  onFinish: (values: ItemValues) => Promise<void>
}
export function BjItemCreatePage({
  path,
  purchase,
  template,
  kindName,
  name,
  saving,
  onFinish,
  ...options
}: CreateProps) {
  return (
    <BjCreatePage<ItemValues>
      title="新增报价明细"
      path={path}
      purchase={purchase}
      template={template}
      detail
      initialValues={emptyItem}
      saving={saving}
      onFinish={onFinish}
    >
      <div className={view.source}>
        <span>{kindName}</span>
        <strong>{name}</strong>
      </div>
      <h2 className={view.group}>服务与费用</h2>
      <BjItemFields {...options} addingItem />
    </BjCreatePage>
  )
}
