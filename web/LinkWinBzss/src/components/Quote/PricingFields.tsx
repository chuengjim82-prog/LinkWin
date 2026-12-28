import { Alert, Button, Form, Input, InputNumber, Select } from 'antd'
import { DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import useLanguage from '@shared/i18n/useLanguage'
import useQuoteText from '@/i18n/useQuoteText'
import type { ItemValues, PriceTier } from '@/types/Common/BjItem'
import usePricingOptions from './usePricingOptions'
import styles from './PricingFields.module.css'

export default function PricingFields() {
  const text = useQuoteText()
  const { ui } = useLanguage()
  const form = Form.useFormInstance<ItemValues>()
  const method = Form.useWatch('recMethod', form) ?? form.getFieldValue('recMethod')
  const mode = Form.useWatch('priceMode', form) ?? form.getFieldValue('priceMode')
  const { methods, modes, loading, failed, retry } = usePricingOptions()
  const rules = [{ required: true, message: text('InvalidItems') }]
  return (
    <>
      {failed && (
        <Alert
          type="error"
          title={text('ReferencesFailed')}
          action={<Button onClick={retry}>{ui('Button.TryAgain')}</Button>}
        />
      )}
      <Form.Item name="recMethod" label={text('RecMethod')} rules={rules}>
        <Select
          loading={loading}
          options={methods}
          onChange={(value: number) => form.setFieldValue('priceMode', value === 1 ? 1 : 2)}
        />
      </Form.Item>
      <Form.Item name="priceMode" label={text('PriceMode')} rules={rules}>
        <Select
          loading={loading}
          disabled={method === 1 || undefined}
          options={modes.filter((o) => (method === 1 ? o.value === 1 : o.value !== 1))}
        />
      </Form.Item>
      {mode === 3 ? (
        <TierList />
      ) : mode === 1 ? (
        <Form.Item label={text('UnitPrice')}>
          <InputNumber value={0} disabled style={{ width: '100%' }} />
        </Form.Item>
      ) : (
        <Form.Item
          label={text('UnitPrice')}
          name="price"
          rules={[{ required: true, message: ui('Form.Fill', { name: text('UnitPrice') }) }]}
        >
          <InputNumber style={{ width: '100%' }} inputMode="decimal" precision={3} />
        </Form.Item>
      )}
    </>
  )
}

function TierList() {
  const text = useQuoteText()
  const form = Form.useFormInstance<ItemValues>()
  const validate = (_: unknown, tiers: PriceTier[]) => {
    if (
      !tiers?.length ||
      tiers.some(
        (t, i) =>
          !t ||
          !Number.isInteger(t.begQty) ||
          !Number.isInteger(t.endQty) ||
          t.begQty < 0 ||
          t.endQty < t.begQty ||
          (i > 0 && t.begQty !== tiers[i - 1].endQty + 1)
      )
    )
      return Promise.reject(new Error(text('InvalidTier')))
    return Promise.resolve()
  }
  return (
    <div className={styles.tiers}>
      <small>{text('TierHint')}</small>
      <Form.List name="tiers" rules={[{ validator: validate }]}>
        {(fields, { add, remove }, { errors }) => (
          <>
            {fields.map(({ key, name }) => (
              <div key={key} className={styles.tier}>
                {(['begQty', 'endQty', 'price'] as const).map((field) => {
                  const price = field === 'price'
                  const label = text(price ? 'UnitPrice' : field === 'begQty' ? 'From' : 'To')
                  return (
                    <Form.Item
                      key={field}
                      name={[name, field]}
                      label={label}
                      rules={[{ required: true, message: label }]}
                    >
                      <InputNumber
                        aria-label={label}
                        style={{ width: '100%' }}
                        min={price ? undefined : 0}
                        max={price ? undefined : 2147483647}
                        inputMode={price ? 'decimal' : 'numeric'}
                        precision={price ? 3 : 0}
                        controls={false}
                      />
                    </Form.Item>
                  )
                })}
                <div className={styles.note}>
                  <Form.Item name={[name, 'remark']}>
                    <Input
                      placeholder={text('Remark')}
                      aria-label={text('Remark')}
                      maxLength={255}
                    />
                  </Form.Item>
                  <Button
                    type="text"
                    danger
                    aria-label={text('RemoveTier')}
                    icon={<DeleteOutlined />}
                    onClick={() => remove(name)}
                  />
                </div>
              </div>
            ))}
            <Form.ErrorList errors={errors} />
            <Button
              block
              type="dashed"
              icon={<PlusOutlined />}
              onClick={() => {
                const last = form.getFieldsValue().tiers?.at(-1)
                add({ begQty: last?.endQty == null ? 1 : last.endQty + 1 })
              }}
            >
              {text('AddTier')}
            </Button>
          </>
        )}
      </Form.List>
    </div>
  )
}
