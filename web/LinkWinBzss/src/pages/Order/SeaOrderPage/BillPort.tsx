import { useEffect, useRef, useState } from 'react'
import { Alert, Button, Form, Input, InputNumber, Select, message } from 'antd'
import MultiLangInput from '@shared/components/MultiLangInput'
import { loadPortTypes } from '@/api/Basc/Option'
import { saveCustPort } from '@/api/Base/CustPort'
import CountrySelect, { useCountries } from '@/components/CountrySelect'
import type { CustPortInput } from '@/types/Base/CustPort'
import type { OptionItem } from '@/types/Basc/Option'
import type { Row } from './model'
import { portMatches, type portEvidence } from './billReview'
import useSeaText from './useSeaText'
import css from './BillReviewModal.module.css'

type Props = {
  port: ReturnType<typeof portEvidence>
  ports: Row[]
  saving: boolean
  setSaving: (saving: boolean) => void
  saved: (row: Row) => void
}
export default function BillPort({ port, ports, saving, setSaving, saved }: Props) {
  const {
    tr,
    ui,
    langCode,
    reference: { text }
  } = useSeaText()
  const [form] =
    Form.useForm<Pick<CustPortInput, 'code' | 'num' | 'countryId' | 'portType' | 'names'>>()
  const countries = useCountries(true)
  const [types, setTypes] = useState<OptionItem[] | null>()
  const [retry, setRetry] = useState(0)
  const lock = useRef(false)
  const [error, setError] = useState('')
  useEffect(() => {
    const ctrl = new AbortController()
    loadPortTypes(ctrl.signal).then(
      (items) => {
        if (!ctrl.signal.aborted) setTypes(items)
      },
      () => {
        if (!ctrl.signal.aborted) setTypes(null)
      }
    )
    return () => ctrl.abort()
  }, [retry])
  const saveText = tr('AiSavePort', '保存清关口岸', 'Save customs port', 'حفظ منفذ التخليص')
  async function save() {
    if (lock.current || saving) return
    lock.current = true
    try {
      const values = await form.validateFields()
      const code = values.code.trim()
      const hits = portMatches(ports, code)
      if (hits.length === 1) {
        saved(hits[0])
        return
      }
      if (hits.length)
        throw new Error(
          tr(
            'AiPortMultiple',
            '口岸编码重复，请手动选择清关口岸',
            'Multiple matching codes. Select the customs port.',
            'رمز مكرر، اختر منفذ التخليص'
          )
        )
      setSaving(true)
      setError('')
      const id = await saveCustPort(undefined, {
        ...values,
        code,
        sortIndex: 0,
        contact: null,
        phone: null,
        address: null,
        remark: null,
        isActived: true
      })
      if (typeof id !== 'number' || !Number.isSafeInteger(id) || id <= 0) throw new Error(saveText)
      saved({
        Id: id,
        Code: code,
        Num: values.num,
        DisplayName: values.names[langCode] || values.names.zh || code
      })
      message.success(ui('Message.Saved'))
    } catch (e) {
      if (e instanceof Error) setError(e.message)
    } finally {
      lock.current = false
      setSaving(false)
    }
  }
  return (
    <section className={css.box} aria-label={saveText}>
      <Alert
        type="info"
        showIcon
        title={tr(
          'AiNewPort',
          '未匹配到清关口岸',
          'No matching customs port',
          'لم يتم العثور على منفذ التخليص'
        )}
        description={tr(
          'AiPortNote',
          '请核对口岸编码并补全资料。保存后立即建档，取消核对不会撤销。',
          'Check the code and complete the details. Saving creates a permanent record.',
          'تحقق من الرمز وأكمل البيانات. الحفظ ينشئ سجلاً دائماً.'
        )}
      />
      <strong>{port.source}</strong>
      <Form
        name="billPort"
        form={form}
        layout="vertical"
        component={false}
        disabled={saving}
        initialValues={{ code: port.code, names: { en: port.source }, portType: 'SeaPort' }}
      >
        <Form.Item
          name="code"
          label={text('CustPort.code')}
          rules={[{ required: true, whitespace: true, max: 50 }]}
        >
          <Input maxLength={50} />
        </Form.Item>
        <Form.Item name="num" label={text('CustPort.num')} rules={[{ required: true }]}>
          <InputNumber style={{ width: '100%' }} min={-2147483648} max={2147483647} precision={0} />
        </Form.Item>
        <MultiLangInput name="names" label={text('CustPort.names')} />
        <Form.Item name="countryId" label={text('CustPort.countryId')} rules={[{ required: true }]}>
          <CountrySelect countries={countries} />
        </Form.Item>
        <Form.Item
          name="portType"
          label={text('CustPort.portType')}
          rules={[{ required: true, type: 'enum', enum: types?.map((t) => t.itemCode) ?? [] }]}
        >
          <Select
            loading={types === undefined}
            options={types?.map((t) => ({
              value: t.itemCode,
              label: t.names?.[langCode] || t.displayName || t.itemCode
            }))}
          />
        </Form.Item>
      </Form>
      {types === null && (
        <Button onClick={() => setRetry((v) => v + 1)}>{ui('Button.TryAgain')}</Button>
      )}
      {types?.length === 0 && <Alert type="warning" title={text('CustPort.NoTypes')} />}
      {error && <Alert type="error" title={error} />}
      <Button
        type="primary"
        disabled={saving || !types?.length || !countries.options?.length}
        onClick={() => void save()}
      >
        {saveText}
      </Button>
    </section>
  )
}
