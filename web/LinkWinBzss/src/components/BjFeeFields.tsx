import { Alert, Button, Form, Select } from 'antd'
import useFeeName from './useFeeName'
import useQuoteFees, { type FeeScope } from './useQuoteFees'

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
