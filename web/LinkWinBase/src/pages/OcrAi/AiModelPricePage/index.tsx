import { useState, useRef } from 'react'
import { Button, Form, InputNumber, Popconfirm, Select, Alert, message } from 'antd'
import { EditOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons'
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
import { list, save, options, remove } from '@/api/OcrAi/AiModelPrice'
import type { AiModelPrice, PriceInput } from '@/types/OcrAi/AiModelPrice'
import { useColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'

export default function AiModelPricePage() {
  const { text, ui } = useAiText()
  const title = text('price')
  usePageTitle(title)
  const can = useFunctionAccess()
  const columns = useColumns()
  const page = useAiList('/ocrai/ai-model-price', list)
  const lookup = useLookup(options)
  const [row, setRow] = useState<AiModelPrice | null>()
  const [keep, setKeep] = useState(false)
  const [saving, setSaving] = useState(false)
  const locked = useRef(false)
  const [session, setSession] = useState(0)
  const guard = useEditGuard(() => setRow(undefined), session)
  function open(item: AiModelPrice | null) {
    setKeep(false)
    setRow(item)
    setSession((x) => x + 1)
  }
  async function submit(v: PriceInput) {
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
  async function deleteTier(item: AiModelPrice) {
    if (locked.current) return
    locked.current = true
    setSaving(true)
    try {
      await remove(item)
      message.success(ui('Message.DeletedShort'))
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
      <DataList<AiModelPrice>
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
            {can('delete') && (
              <Popconfirm title={text('deletePrice')} onConfirm={() => void deleteTier(item)}>
                <Button
                  type="text"
                  size="small"
                  aria-label={ui('Button.Delete')}
                  disabled={saving}
                  danger
                  icon={<DeleteOutlined />}
                >
                  {mobile ? ui('Button.Delete') : null}
                </Button>
              </Popconfirm>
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
          formId="AiModelPrice-editor"
          saving={saving}
          onCancel={() => {
            if (!locked.current) guard.cancel()
          }}
          footerStart={
            !row && <ContinueAdding checked={keep} onChange={setKeep} disabled={saving} />
          }
        >
          <Alert type="info" showIcon title={text('unit')} />
          {lookup.error && <Button onClick={lookup.retry}>{ui('Message.LoadRetry')}</Button>}
          <Form<PriceInput>
            key={session}
            layout="vertical"
            id="AiModelPrice-editor"
            disabled={saving || !lookup.data}
            initialValues={row ?? {}}
            onValuesChange={guard.mark}
            onFinish={(values) => void submit(values)}
            scrollToFirstError={{ focus: true }}
          >
            <Form.Item name="modelId" label={text('modelName')} rules={[{ required: true }]}>
              <Select
                disabled={!!row}
                options={(lookup.data ?? []).map((m) => ({
                  label: m.code + ' · ' + m.modelName + ' (' + m.currency + ')',
                  value: m.id
                }))}
              />
            </Form.Item>
            <Form.Item
              name="maxInputTokens"
              label={text('maxInputTokens')}
              rules={[{ required: true }]}
            >
              <InputNumber min={1} max={2147483647} precision={0} className={styles.field ?? ''} />
            </Form.Item>
            <Form.Item name="inputPrice" label={text('inputPrice')} rules={[{ required: true }]}>
              <InputNumber min={0} precision={8} className={styles.field ?? ''} />
            </Form.Item>
            <Form.Item name="outputPrice" label={text('outputPrice')} rules={[{ required: true }]}>
              <InputNumber min={0} precision={8} className={styles.field ?? ''} />
            </Form.Item>
          </Form>
        </EditorDrawer>
      )}
    </section>
  )
}
