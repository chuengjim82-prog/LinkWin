import { useState, useRef } from 'react'
import { Button, Form, Input, InputNumber, Switch, Select, Alert, message } from 'antd'
import { EditOutlined, PlusOutlined } from '@ant-design/icons'
import AiNames from '@/components/OcrAi/AiNames'
import DataList from '@shared/components/DataList'
import SearchBar from '@shared/components/SearchBar'
import EditorDrawer from '@shared/components/EditorDrawer'
import ContinueAdding from '@shared/components/ContinueAdding'
import { useEditGuard } from '@shared/hooks/useEditGuard'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import { usePageTitle } from '@/branding'
import { useAiList } from '@/components/OcrAi/useAiList'
import { useAiText } from '@/components/OcrAi/useAiText'
import { useLookup } from '@/components/OcrAi/useLookup'
import { list, save, options } from '@/api/OcrAi/AiModel'
import type { AiModel, ModelInput } from '@/types/OcrAi/AiModel'
import { useColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'

export default function AiModelPage() {
  const { text, ui, base } = useAiText()
  const title = text('model')
  usePageTitle(title)
  const can = useFunctionAccess()
  const columns = useColumns()
  const page = useAiList('/ocrai/ai-model', list)
  const lookup = useLookup(options)
  const [row, setRow] = useState<AiModel | null>()
  const [keep, setKeep] = useState(false)
  const [saving, setSaving] = useState(false)
  const locked = useRef(false)
  const [session, setSession] = useState(0)
  const guard = useEditGuard(() => setRow(undefined), session)
  function open(item: AiModel | null) {
    setKeep(false)
    setRow(item)
    setSession((x) => x + 1)
  }
  async function submit(v: ModelInput) {
    if (locked.current) return
    locked.current = true
    setSaving(true)
    try {
      await save(row?.id, { ...v, ...(row ? { rowVer: row.rowVer } : {}) })
      guard.clear()
      if (!row && keep) setSession((x) => x + 1)
      else setRow(undefined)
      message.success(ui('Message.SavedShort'))
      page.refresh()
    } catch {
      /* 请求层统一显示错误 */
    } finally {
      locked.current = false
      setSaving(false)
    }
  }

  return (
    <section className={styles.page} aria-label={title}>
      <DataList<AiModel>
        {...page.list}
        columns={columns}
        stickyHeader
        filters={
          <SearchBar
            {...page.filters}
            placeholder={text('keyword')}
            actions={
              can('create') ? (
                <Button type="primary" icon={<PlusOutlined />} onClick={() => open(null)}>
                  {ui('Button.Create')}
                </Button>
              ) : null
            }
          />
        }
        actions={(item, mobile) => (
          <>
            {can('edit') && (
              <Button
                type="text"
                size="small"
                aria-label={ui('Button.Edit')}
                icon={<EditOutlined />}
                onClick={() => open(item)}
              >
                {mobile ? ui('Button.Edit') : null}
              </Button>
            )}
          </>
        )}
        cardClassName={styles.card}
        cardLabel={(item) => item.modelName}
        cardContent={(item, actions) => (
          <MobileCards row={item} actions={actions} columns={columns} />
        )}
      />
      {row !== undefined && (
        <EditorDrawer
          mobileDrawer
          title={title + ' · ' + ui(row ? 'Button.Edit' : 'Button.Create')}
          formId="AiModel-editor"
          saving={saving}
          onCancel={() => {
            if (!locked.current) guard.cancel()
          }}
          footerStart={
            !row && <ContinueAdding checked={keep} onChange={setKeep} disabled={saving} />
          }
        >
          <Alert type="info" showIcon title={text('modelTip')} />
          {lookup.error && <Button onClick={lookup.retry}>{ui('Message.LoadRetry')}</Button>}
          <Form<ModelInput>
            key={session}
            layout="vertical"
            id="AiModel-editor"
            disabled={saving || !lookup.data}
            initialValues={
              row ?? {
                currency: 'CNY',
                isEnabled: false,
                temperature: 0,
                maxTokens: 8192,
                disableThinking: true
              }
            }
            onValuesChange={guard.mark}
            onFinish={(values) => void submit(values)}
            scrollToFirstError={{ focus: true }}
          >
            <Form.Item
              name="code"
              label={text('code')}
              rules={[{ required: true, pattern: /^[A-Za-z0-9_.-]{1,64}$/ }]}
            >
              <Input disabled={!!row} maxLength={64} />
            </Form.Item>
            <AiNames />
            <Form.Item name="providerId" label={text('provider')} rules={[{ required: true }]}>
              <Select
                options={(lookup.data ?? []).map((p) => ({
                  label:
                    p.code + ' · ' + ((base === 'ar' ? p.ar : base === 'en' ? p.en : p.zh) || p.zh),
                  value: p.id,
                  disabled: !p.isEnabled
                }))}
              />
            </Form.Item>
            <Form.Item
              name="modelName"
              label={text('modelName')}
              rules={[{ required: true, pattern: /^[A-Za-z0-9_.:/-]{1,128}$/ }]}
            >
              <Input maxLength={128} />
            </Form.Item>
            <Form.Item
              name="currency"
              label={text('currency')}
              rules={[{ required: true, pattern: /^[A-Z]{3}$/ }]}
              normalize={(value: string) => value.toUpperCase()}
            >
              <Input disabled={!!row} maxLength={3} />
            </Form.Item>
            <Form.Item name="temperature" label={text('temperature')} rules={[{ required: true }]}>
              <InputNumber min={0} max={2} step={0.1} precision={2} />
            </Form.Item>
            <Form.Item name="maxTokens" label={text('tokens')} rules={[{ required: true }]}>
              <InputNumber min={1} max={1048576} precision={0} />
            </Form.Item>
            <Form.Item name="disableThinking" label={text('thinking')} valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item name="extraParams" label={text('extra')}>
              <Input.TextArea rows={3} maxLength={8000} placeholder={'{"top_p":0.9}'} />
            </Form.Item>
            <Form.Item name="isEnabled" label={ui('Button.Enable')} valuePropName="checked">
              <Switch />
            </Form.Item>
          </Form>
        </EditorDrawer>
      )}
    </section>
  )
}
