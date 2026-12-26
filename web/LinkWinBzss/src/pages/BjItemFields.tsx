import useLanguage from '@shared/i18n/useLanguage'
import useQuoteText from '@/i18n/useQuoteText'
import BjFeeFields from '@/components/BjFeeFields'
import CurrencyInput from '@/components/cgBj/CurrencyInput'
import { resolveCurrency } from '@/components/cgBj/currencyCodes'
import BjFeePicker from '@/components/BjFeePicker'
import type { FeeScope } from '@/components/useQuoteFees'
import type { ItemValues } from '@/types/bjItems'
import ContinueAdding from '@shared/components/ContinueAdding'
import { useState, type ReactNode } from 'react'
import { Form, Input, InputNumber, Switch } from 'antd'
import EditorDrawer from '@shared/components/EditorDrawer'
import editor from '@shared/components/EditorDrawer.module.css'
import view from './CgBjTemplatePage.module.css'

export type { ItemValues }

const emptyItem = {
  isPayOn: false,
  begQty: 0,
  endQty: 0,
  price: 0,
  currency: '',
  withTax: false,
  taxRate: 0,
  remark: ''
}

function BjItemFields({ row, ...scope }: FeeScope & { row: ItemValues }) {
  const text = useQuoteText()
  const { ui } = useLanguage()
  return (
    <>
      <BjFeeFields fees={scope.fees} current={row.feeItemId} />
      <Form.Item
        className={editor.toggle}
        label={text('PaidFor')}
        name="isPayOn"
        valuePropName="checked"
      >
        <Switch checkedChildren={ui('Form.Yes')} unCheckedChildren={ui('Form.No')} />
      </Form.Item>
      <h2 className={view.group}>{text('Pricing')}</h2>
      <Form.Item label={text('Unit')} htmlFor="quote-item-unit">
        <Input id="quote-item-unit" value={row.unit} disabled />
      </Form.Item>
      <Form.Item
        label={text('From')}
        name="begQty"
        rules={[{ required: true, message: ui('Form.Fill', { name: text('From') }) }]}
      >
        <InputNumber style={{ width: '100%' }} inputMode="numeric" precision={0} />
      </Form.Item>
      <Form.Item
        label={text('To')}
        name="endQty"
        rules={[{ required: true, message: ui('Form.Fill', { name: text('To') }) }]}
      >
        <InputNumber style={{ width: '100%' }} inputMode="numeric" precision={0} />
      </Form.Item>
      <Form.Item
        label={text('UnitPrice')}
        name="price"
        rules={[{ required: true, message: ui('Form.Fill', { name: text('UnitPrice') }) }]}
      >
        <InputNumber style={{ width: '100%' }} inputMode="decimal" precision={3} />
      </Form.Item>
      <Form.Item
        label={text('Money')}
        name="currency"
        validateTrigger="onBlur"
        rules={[
          {
            required: !!row.currency,
            validator: async (_, value?: string) => {
              if (value?.trim()) await resolveCurrency(value)
              else if (row.currency) throw new Error(text('ChooseCurrency'))
            }
          }
        ]}
      >
        <CurrencyInput />
      </Form.Item>
      <Form.Item
        label={text('TaxRate')}
        name="taxRate"
        rules={[{ required: true, message: ui('Form.Fill', { name: text('TaxRate') }) }]}
      >
        <InputNumber style={{ width: '100%' }} inputMode="decimal" precision={3} />
      </Form.Item>
      <Form.Item
        className={editor.toggle}
        label={text('WithTax')}
        name="withTax"
        valuePropName="checked"
      >
        <Switch checkedChildren={ui('Form.Yes')} unCheckedChildren={ui('Form.No')} />
      </Form.Item>
      <Form.Item label={text('Remark')} name="remark">
        <Input.TextArea
          maxLength={255}
          autoSize={{ minRows: 3, maxRows: 6 }}
          showCount
          placeholder={text('PriceNote')}
        />
      </Form.Item>
    </>
  )
}

type Props = FeeScope & {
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
  const text = useQuoteText()
  const [keepAdding, setKeepAdding] = useState(continuing)
  const [form] = Form.useForm<ItemValues>()
  if (!row)
    return (
      <BjFeePicker
        key={[options.kindId, options.typeId, options.productId].join(':')}
        scope={options}
        optionsNotice={optionsNotice}
        saving={saving}
        onCancel={back}
        onConfirm={(items) => {
          void onFinish(
            items.map(({ value: feeItemId, unit }) => ({
              ...emptyItem,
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
      title={text('EditDetails')}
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
        onFinish={(values) =>
          void onFinish(
            [
              {
                ...values,
                feeItemId: row.feeItemId,
                unit: row.unit,
                currency: values.currency?.trim().toUpperCase() || ''
              }
            ],
            keepAdding
          )
        }
      >
        {optionsNotice}
        <div className={view.source}>
          <span>{kindName}</span>
          <strong>{name}</strong>
        </div>
        <h2 className={view.group}>{text('Services')}</h2>
        <BjItemFields {...options} row={row} />
      </Form>
    </EditorDrawer>
  )
}
