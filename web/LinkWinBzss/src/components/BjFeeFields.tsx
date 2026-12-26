import useLanguage from '@shared/i18n/useLanguage'
import useQuoteText from '@/i18n/useQuoteText'
import { Alert, Button, Form, Select } from 'antd'
import useFeeName from './useFeeName'
import useQuoteFees, { type FeeScope } from './useQuoteFees'

export default function BjFeeFields({ current, ...scope }: FeeScope & { current: number }) {
  const { options, loading, error, retry } = useQuoteFees(scope)
  const text = useQuoteText()
  const { ui } = useLanguage()
  const { feeName } = useFeeName()
  const form = Form.useFormInstance<{ unit: string }>()
  if (!options.some((o) => o.value === current)) {
    const label = feeName(scope.fees.find((f) => f.id === current)) || '#' + current
    options.unshift({ value: current, label, searchText: label, unit: '' })
  }
  return (
    <>
      {error && (
        <Alert
          type="error"
          title={error}
          action={<Button onClick={retry}>{ui('Button.TryAgain')}</Button>}
        />
      )}
      <Form.Item
        label={text('Fee')}
        name="feeItemId"
        rules={[{ required: true, message: ui('Form.SelectNamed', { name: text('Fee') }) }]}
      >
        <Select
          loading={loading}
          disabled={loading || !!error}
          options={options}
          placeholder={ui('Form.SelectNamed', { name: text('Fee') })}
          showSearch={{ optionFilterProp: 'searchText' }}
          onChange={(id) =>
            form.setFieldValue('unit', options.find((o) => o.value === id)?.unit ?? '')
          }
        />
      </Form.Item>
    </>
  )
}
