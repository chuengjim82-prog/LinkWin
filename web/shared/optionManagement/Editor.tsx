import { useEditGuard } from '../hooks/useEditGuard'
import useLanguage from '../i18n/useLanguage'
import { useRef, useState } from 'react'
import { Form, Input, InputNumber, Select, message } from 'antd'
import EditorDrawer from '../components/EditorDrawer'
import MultiLangInput from '../components/MultiLangInput'
import ContinueAdding from '../components/ContinueAdding'
import type { OptionApi } from './types'
import type { Choice, EditTarget, Kind, Item, Row } from './types'

type Props = {
  api: OptionApi
  lookupError: React.ReactNode
  target: EditTarget
  apps: Choice[] | undefined
  appsId: number
  current: Row | undefined
  appName: (id: number) => string
  onCancel: () => void
  onSaved: (row: Row) => void
}

function label(row: Row, appName: Props['appName'], langCode: string, defaultCode: string) {
  return 'kindCode' in row
    ? (appName(row.appsId) ? appName(row.appsId) + ' · ' : '') +
        (row.names[langCode] ||
          row.names[defaultCode] ||
          row.names.zh ||
          row.displayName ||
          row.kindCode) +
        ' (' +
        row.kindCode +
        ')'
    : ''
}

export default function Editor({
  api: { loadRows, saveOption },
  lookupError,
  target,
  apps,
  appsId,
  current,
  appName,
  onCancel,
  onSaved
}: Props) {
  const {
    ui,
    actionName,
    langCode,
    defaultCode,
    reference: { text }
  } = useLanguage()
  const { kind, row } = target
  const codeLabel = text(kind ? 'Options.KindCode' : 'Options.ItemCode')
  const required = (name: string, select = false) => ({
    required: true,
    message: ui(select ? 'Form.SelectNamed' : 'Form.Enter', { name })
  })
  const [saving, busy] = useState(false)
  const locked = useRef(false)
  const [keep, setKeep] = useState(false)
  const [version, reset] = useState(0)
  const guard = useEditGuard(onCancel, version)
  const [choices, setChoices] = useState<Row[]>()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  // 首次展开时独立加载，按完整标签搜索，包含应用名、类别名和编码。
  async function loadChoices(open: boolean) {
    if (!open || choices || loading) return
    setLoading(true)
    setError(false)
    try {
      const rows: Row[] = []
      for (let page = 1; ; page++) {
        const result = await loadRows({ page, size: 200, keyword: '' })
        rows.push(...result.items)
        if (rows.length >= result.total) break
        if (!result.items.length) throw new Error()
      }
      setChoices(rows)
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  async function save(data: Kind | Item) {
    if (locked.current) return
    locked.current = true
    busy(true)
    try {
      const id = await saveOption(row?.id, data)
      const code =
        'kindCode' in data ? { kindCode: data.kindCode.trim() } : { itemCode: data.itemCode.trim() }
      const names = { ...row?.names, ...data.names }
      guard.clear()
      onSaved({ ...row, ...data, ...code, names, id })
      message.success(ui('Message.Saved'))
      if (!row && keep) {
        reset((n) => n + 1)
      } else onCancel()
    } catch {
      /* 请求层显示错误，保留表单 */
    } finally {
      locked.current = false
      busy(false)
    }
  }

  const options = (choices ?? []).map((r) => ({
    value: r.id,
    label: label(r, appName, langCode, defaultCode)
  }))
  if (current && !choices?.some((r) => r.id === current.id))
    options.unshift({ value: current.id, label: label(current, appName, langCode, defaultCode) })
  return (
    <EditorDrawer
      title={actionName(
        ui(row ? 'Button.Edit' : 'Button.Create'),
        text(kind ? 'Options.Kind' : 'Options.Item')
      )}
      mobileDrawer
      formId="option-editor"
      saving={saving}
      onCancel={() => {
        if (!locked.current) guard.cancel()
      }}
      footerStart={!row && <ContinueAdding checked={keep} onChange={setKeep} disabled={saving} />}
    >
      {kind && lookupError}
      <Form<Kind | Item>
        key={version}
        onValuesChange={guard.mark}
        id="option-editor"
        layout="vertical"
        disabled={saving}
        initialValues={row ?? { sortIndex: 0, appsId, kindId: current?.id }}
        onFinish={(data) => void save(data)}
      >
        {kind ? (
          apps && (
            <Form.Item
              label={text('Options.App')}
              name="appsId"
              rules={[required(text('Options.App'), true)]}
            >
              <Select options={apps} />
            </Form.Item>
          )
        ) : (
          <Form.Item
            label={text('Options.Category')}
            name="kindId"
            rules={[required(text('Options.Category'), true)]}
            help={error ? text('Options.Failed') : undefined}
          >
            <Select
              loading={loading}
              options={options}
              onOpenChange={(open) => void loadChoices(open)}
              showSearch={{ optionFilterProp: 'label' }}
            />
          </Form.Item>
        )}
        <Form.Item
          label={codeLabel}
          name={kind ? 'kindCode' : 'itemCode'}
          rules={[{ ...required(codeLabel), whitespace: true }]}
        >
          <Input maxLength={100} />
        </Form.Item>
        <MultiLangInput name="names" label={text(kind ? 'Options.KindName' : 'Options.ItemName')} />
        <Form.Item
          label={text('Options.sortIndex')}
          name="sortIndex"
          rules={[required(text('Options.sortIndex'))]}
        >
          <InputNumber precision={0} style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item label={text('Options.remark')} name="remark">
          <Input.TextArea maxLength={255} />
        </Form.Item>
      </Form>
    </EditorDrawer>
  )
}
