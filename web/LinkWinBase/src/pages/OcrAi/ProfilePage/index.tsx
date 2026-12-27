import { useState, useRef } from 'react'
import { Button, Form, Input, Switch, InputNumber, Select, Alert, message } from 'antd'
import { EditOutlined, PlusOutlined } from '@ant-design/icons'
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
import { list, save, options } from '@/api/OcrAi/Profile'
import type { Profile, ProfileInput } from '@/types/OcrAi/Profile'
import { useColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'

export default function ProfilePage() {
  const { text, ui } = useAiText()
  const title = text('profile')
  usePageTitle(title)
  const can = useFunctionAccess()
  const columns = useColumns()
  const page = useAiList('/ocrai/profile', list)
  const lookup = useLookup(options)
  const [row, setRow] = useState<Profile | null>()
  const [keep, setKeep] = useState(false)
  const [saving, setSaving] = useState(false)
  const locked = useRef(false)
  const [session, setSession] = useState(0)
  const guard = useEditGuard(() => setRow(undefined), session)
  function open(item: Profile | null) {
    setKeep(false)
    setRow(item)
    setSession((x) => x + 1)
  }
  async function submit(v: ProfileInput) {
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
      <DataList<Profile>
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
        cardLabel={(item) => item.profileCode}
        cardContent={(item, actions) => (
          <MobileCards row={item} actions={actions} columns={columns} />
        )}
      />
      {row !== undefined && (
        <EditorDrawer
          mobileDrawer
          title={title + ' · ' + ui(row ? 'Button.Edit' : 'Button.Create')}
          formId="Profile-editor"
          saving={saving}
          onCancel={() => {
            if (!locked.current) guard.cancel()
          }}
          footerStart={
            !row && <ContinueAdding checked={keep} onChange={setKeep} disabled={saving} />
          }
        >
          <Alert type="info" showIcon title={text('profileTip')} />
          {lookup.error && <Button onClick={lookup.retry}>{ui('Message.LoadRetry')}</Button>}
          <Form<ProfileInput>
            key={session}
            layout="vertical"
            id="Profile-editor"
            disabled={saving || !lookup.data}
            initialValues={
              row ?? {
                ocrAction: 'BL',
                actionCode: 'BL',
                priority: 100,
                isActive: true,
                isDefault: false,
                matchRule: '{}',
                ocrCheckRule: '{}'
              }
            }
            onValuesChange={guard.mark}
            onFinish={(values) => void submit(values)}
            scrollToFirstError={{ focus: true }}
          >
            {(['ocrAction', 'profileCode'] as const).map((k) => (
              <Form.Item
                key={k}
                name={k}
                label={text(k)}
                rules={[{ required: true, pattern: /^[A-Za-z][A-Za-z0-9_]{0,63}$/ }]}
              >
                <Input disabled={!!row} maxLength={64} />
              </Form.Item>
            ))}
            {(['zh', 'en', 'ar'] as const).map((k) => (
              <Form.Item
                key={k}
                name={k}
                label={text('profileName') + ' · ' + k}
                rules={[{ required: k === 'zh' }]}
              >
                <Input maxLength={100} />
              </Form.Item>
            ))}
            <Form.Item name="actionCode" label={text('actionCode')}>
              <Select
                allowClear
                options={['BL', 'Invoice'].map((value) => ({ value, label: value }))}
              />
            </Form.Item>
            <Form.Item name="modelCode" label={text('code')} rules={[{ required: true }]}>
              <Select
                options={(lookup.data ?? [])
                  .filter((m) => m.isEnabled && m.providerEnabled !== false)
                  .map((m) => ({ value: m.code, label: m.code + ' · ' + m.modelName }))}
              />
            </Form.Item>
            <Form.Item name="priority" label={text('priority')} rules={[{ required: true }]}>
              <InputNumber precision={0} min={0} max={100000} />
            </Form.Item>
            <Form.Item name="isDefault" label={text('isDefault')} valuePropName="checked">
              <Switch disabled={!!row} />
            </Form.Item>
            <Form.Item name="isActive" label={ui('Button.Enable')} valuePropName="checked">
              <Switch />
            </Form.Item>
            {(['matchRule', 'ocrCheckRule', 'ocrPrompt'] as const).map((k) => (
              <Form.Item
                key={k}
                name={k}
                label={text(k)}
                rules={[{ required: true }]}
                extra={
                  k === 'matchRule'
                    ? '{"CarrierCode":["MSC"],"Keywords":["MSC LINE"],"MatchMode":"Any"}'
                    : k === 'ocrCheckRule'
                      ? '{"Required":["WaybillNo"],"MaxLength":{"WaybillNo":64}}'
                      : null
                }
              >
                <Input.TextArea
                  rows={4}
                  maxLength={k === 'ocrPrompt' ? 8000 : 4000}
                  dir={k === 'ocrPrompt' ? 'auto' : 'ltr'}
                />
              </Form.Item>
            ))}
            <Form.Item name="remark" label={text('profileRemark')}>
              <Input maxLength={500} />
            </Form.Item>
          </Form>
        </EditorDrawer>
      )}
    </section>
  )
}
