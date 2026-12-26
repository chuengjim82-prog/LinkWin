import useQuoteText from '@/i18n/useQuoteText'
import { Form, Input } from 'antd'
import useFeeName from '@/components/useFeeName'
import type { FeeScope } from './useQuoteFees'

export default function BjFeeFields({
  current,
  fees
}: Pick<FeeScope, 'fees'> & { current: number }) {
  const text = useQuoteText()
  const { feeName } = useFeeName()
  const label = feeName(fees.find((fee) => fee.id === current)) || '#' + current
  return (
    <Form.Item label={text('Fee')} htmlFor="quote-item-fee">
      <Input id="quote-item-fee" value={label} disabled />
    </Form.Item>
  )
}
