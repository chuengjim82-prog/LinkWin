import { Form, Input } from 'antd'
import { useAiText } from './useAiText'
export default function AiNames() {
  const { text } = useAiText()
  return (
    <>
      {(
        [
          ['zh', '中文'],
          ['en', 'English'],
          ['ar', 'العربية']
        ] as const
      ).map(([code, label]) => (
        <Form.Item
          key={code}
          name={code}
          label={text('display') + ' · ' + label}
          rules={[{ required: code === 'zh', whitespace: true }]}
        >
          <Input maxLength={150} dir={code === 'ar' ? 'rtl' : 'ltr'} />
        </Form.Item>
      ))}
    </>
  )
}
