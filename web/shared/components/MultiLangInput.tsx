import { Form, Input } from 'antd'
import useLanguage from '../i18n/useLanguage'

export type InputLanguage = {
  langCode: string
  langName: string
  isFromRtl: boolean
  field?: string[]
  readOnly?: boolean
}

type Props = {
  name: string
  label?: string
  languages?: InputLanguage[]
  requiredLanguages?: string[]
  maxLength?: number
  multiline?: boolean
}

// 默认表单值为 { [语言编码]: 文本 }，语言维护页可为原文和明细分别指定字段路径。
export default function MultiLangInput({
  name,
  label,
  languages,
  requiredLanguages = ['zh'],
  maxLength = 250,
  multiline = false
}: Props) {
  const locale = useLanguage()
  const options: InputLanguage[] = languages ?? locale.languages
  const rows = options.some((l) => l.langCode === 'zh')
    ? options
    : [{ langCode: 'zh', langName: '中文', isFromRtl: false }, ...options]
  return (
    <>
      {rows.map((l) => {
        const title = label ? label + ' · ' + l.langName : l.langName
        const attrs = {
          dir: l.isFromRtl ? 'rtl' : 'ltr',
          lang: l.langCode,
          readOnly: l.readOnly,
          maxLength,
          style: { textAlign: 'start' as const }
        }
        return (
          <Form.Item
            key={l.langCode}
            name={l.field ?? [name, l.langCode]}
            label={title}
            rules={
              requiredLanguages.includes(l.langCode)
                ? [{ required: true, whitespace: true, message: title + ' *' }]
                : []
            }
          >
            {multiline ? (
              <Input.TextArea {...attrs} autoSize={{ minRows: 2, maxRows: 5 }} />
            ) : (
              <Input {...attrs} />
            )}
          </Form.Item>
        )
      })}
    </>
  )
}
