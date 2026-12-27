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
import { list, save, testProvider } from '@/api/OcrAi/AiProvider'
import type { AiProvider, ProviderInput } from '@/types/OcrAi/AiProvider'
import { useColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'

export default function AiProviderPage() {
  const { text, ui } = useAiText()
  const title = text('providers')
  usePageTitle(title)
  const can = useFunctionAccess()
  const columns = useColumns()
  const page = useAiList('/ocrai/ai-provider', list)
  const [testing, setTesting] = useState<number>()
  async function check(id: number) {
    if (testing) return
    setTesting(id)
    try {
      await testProvider(id)
      message.success(text('tested'))
    } catch {
      /* 请求层显示错误 */
    } finally {
      setTesting(undefined)
    }
  }
  const [row, setRow] = useState<AiProvider | null>()
  const [keep, setKeep] = useState(false)
  const [saving, setSaving] = useState(false)
  const locked = useRef(false)
  const [session, setSession] = useState(0)
  const guard = useEditGuard(() => setRow(undefined), session)
  function open(item: AiProvider | null) {
    setKeep(false)
    setRow(item)
    setSession((x) => x + 1)
  }
  async function submit(v: ProviderInput) {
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
      <DataList<AiProvider>
        {...page.list}
        columns={columns}
        stickyHeader
        filters={
          <SearchBar
            {...page.filters}
            placeholder={text('providerSearch')}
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
                type="link"
                size="small"
                loading={testing === item.id}
                disabled={!!testing && testing !== item.id}
                onClick={() => void check(item.id)}
              >
                {text('check')}
              </Button>
            )}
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
        cardLabel={(item) => item.code}
        cardContent={(item, actions) => (
          <MobileCards row={item} actions={actions} columns={columns} />
        )}
      />
      {row !== undefined && (
        <EditorDrawer
          mobileDrawer
          title={title + ' · ' + ui(row ? 'Button.Edit' : 'Button.Create')}
          formId="AiProvider-editor"
          saving={saving}
          onCancel={() => {
            if (!locked.current) guard.cancel()
          }}
          footerStart={
            !row && <ContinueAdding checked={keep} onChange={setKeep} disabled={saving} />
          }
        >
          <Alert type="info" showIcon title={text('keyTip')} />
          <Form<ProviderInput>
            key={session}
            layout="vertical"
            id="AiProvider-editor"
            disabled={saving}
            initialValues={
              row ?? { protocol: 'OpenAICompatible', timeoutSeconds: 120, isEnabled: false }
            }
            onValuesChange={guard.mark}
            onFinish={(values) => void submit(values)}
            scrollToFirstError={{ focus: true }}
          >
            <Form.Item
              name="code"
              label={text('providerCode')}
              rules={[{ required: true, pattern: /^[A-Za-z0-9_.-]{1,64}$/ }]}
            >
              <Input disabled={!!row} maxLength={64} />
            </Form.Item>
            <AiNames />
            <Form.Item name="protocol" label={text('protocol')} rules={[{ required: true }]}>
              <Select options={[{ label: 'OpenAI Compatible', value: 'OpenAICompatible' }]} />
            </Form.Item>
            <Form.Item
              name="baseUrl"
              label={text('url')}
              rules={[{ required: true, type: 'url', pattern: /^https:\/\// }]}
            >
              <Input dir="ltr" maxLength={500} placeholder="https://example.com/v1/" />
            </Form.Item>
            <Form.Item
              name="apiKey"
              label="API Key"
              dependencies={['baseUrl']}
              rules={[
                ({ getFieldValue }) => ({
                  required: !row || getFieldValue('baseUrl') !== row.baseUrl,
                  whitespace: true
                })
              ]}
            >
              <Input.Password
                dir="ltr"
                autoComplete="new-password"
                maxLength={4096}
                placeholder={row?.hasKey ? '••••••••' : ''}
              />
            </Form.Item>
            <Form.Item name="timeoutSeconds" label={text('timeout')} rules={[{ required: true }]}>
              <InputNumber min={5} max={600} precision={0} />
            </Form.Item>
            <Form.Item name="remark" label={text('profileRemark')}>
              <Input.TextArea rows={2} maxLength={500} />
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
