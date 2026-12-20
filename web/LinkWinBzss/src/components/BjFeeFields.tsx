import { Alert, Button, Form, Input, InputNumber, Select } from 'antd'
import useFeeName from './useFeeName'
import useQuoteFees, { type FeeChoice, type FeeScope } from './useQuoteFees'
import styles from './BjFeeFields.module.css'

export default function BjFeeFields({ current, ...scope }: FeeScope & { current: number }) {
  const { options, loading, error, retry } = useQuoteFees(scope)
  const { feeName } = useFeeName()
  const form = Form.useFormInstance<{ unit: string }>()
  if (!options.some((o) => o.value === current)) {
    const label = feeName(scope.fees.find((f) => f.id === current)) || '#' + current
    options.unshift({ value: current, label, searchText: label, unit: '' })
  }
  return (
    <>
      {error && <Alert type="error" title={error} action={<Button onClick={retry}>重试</Button>} />}
      <Form.Item
        label="费用项目"
        name="feeItemId"
        rules={[{ required: true, message: '请选择费用项目' }]}
      >
        <Select
          loading={loading}
          disabled={loading || !!error}
          options={options}
          placeholder="请选择费用项目"
          showSearch={{ optionFilterProp: 'searchText' }}
          onChange={(id) =>
            form.setFieldValue('unit', options.find((o) => o.value === id)?.unit ?? '')
          }
        />
      </Form.Item>
    </>
  )
}
export function BjCharges({ selected, onChange }: { selected: FeeChoice[]; onChange: () => void }) {
  return (
    <>
      <div className={styles.change}>
        <strong>费用项目（{selected.length} 项）</strong>
        <Button type="link" onClick={onChange}>
          重新选择
        </Button>
      </div>
      {selected.map((fee) => {
        const id = fee.value
        return (
          <section key={id} className={styles.line}>
            <h3>{fee.label}</h3>
            <div className={styles.inputs}>
              <Form.Item
                name={['charges', String(id), 'unit']}
                label="单位"
                initialValue={fee.unit ?? ''}
                rules={[{ required: true, whitespace: true, message: '请输入单位' }]}
              >
                <Input maxLength={50} placeholder="单位" />
              </Form.Item>
              <Form.Item
                name={['charges', String(id), 'price']}
                label="单价"
                rules={[{ required: true, message: '请输入单价' }]}
              >
                <InputNumber inputMode="decimal" precision={3} placeholder="请输入单价" />
              </Form.Item>
            </div>
          </section>
        )
      })}
    </>
  )
}
