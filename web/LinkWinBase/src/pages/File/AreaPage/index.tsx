import { useEditGuard } from '@shared/hooks/useEditGuard'
import useLanguage from '@shared/i18n/useLanguage'
import SearchBar from '@shared/components/SearchBar'
import { useFileList } from '@/hooks/useFileList'
import DataList from '@shared/components/DataList'
import EditorDrawer from '@shared/components/EditorDrawer'
import useMediaQuery from '@shared/components/useMediaQuery'
import ContinueAdding from '@shared/components/ContinueAdding'
import cardStyles from '@/pages/Crud/RecordCard.module.css'
import { useDesktopColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import { useRef, useState } from 'react'
import { Alert, Button, Form, Input, InputNumber, Modal, Select, Tooltip, message } from 'antd'
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import { usePageTitle } from '@/branding'
import { createArea, deleteArea, listBuckets, pageAreas, updateArea } from '@/api/File/File'
import type { Bucket, FileArea, FileAreaSave } from '@/types/File/File'
import styles from './index.module.css'
import { textBytes } from '@/resources/file'

function loadPage(
  request: {
    page: number
    size: number
    keyword: string
    bucketId?: number | undefined
  },
  signal: AbortSignal
) {
  return pageAreas(request.page, request.size, request.keyword, signal)
}

export default function AreaPage() {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  const [modal, holder] = Modal.useModal()
  function byteRule(label: string, max: number) {
    return {
      validator: (_: unknown, value: string | undefined) => {
        const trimmed = value?.trim() ?? ''
        if (!trimmed) return Promise.reject(new Error(text('FileArea.Required', { label })))
        return textBytes(trimmed) > max
          ? Promise.reject(new Error(text('FileArea.Bytes', { label, max })))
          : Promise.resolve()
      }
    }
  }

  usePageTitle(text('FileArea.Title'))
  const { list, filters, refresh } = useFileList(loadPage, '/file/area')
  const columns = useDesktopColumns()
  const mobile = useMediaQuery('(max-width: 767px)')
  const [keep, setKeep] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<FileArea | null>(null)
  const [buckets, setBuckets] = useState<Bucket[]>([])
  const [formKey, setFormKey] = useState(0)
  const guard = useEditGuard(() => setOpen(false), formKey)
  const locked = useRef(false)
  const [initial, setInitial] = useState<Partial<FileAreaSave>>()

  const [failed, setFailed] = useState(false)
  const [loadingBuckets, setLoadingBuckets] = useState(false)
  async function loadBuckets() {
    setLoadingBuckets(true)
    try {
      const items = await listBuckets()
      setFailed(false)
      setBuckets(items)
      return items
    } catch {
      setFailed(true)
      setBuckets([])
      return []
    } finally {
      setLoadingBuckets(false)
    }
  }

  async function openCreate() {
    const items = await loadBuckets()
    const bucketId = items[0]?.id
    setKeep(false)
    setEditing(null)
    setInitial({
      ...(typeof bucketId === 'number' ? { bucketId } : {}),
      appName: '',
      areaName: '',
      ownerKey: '',
      sortIndex: null,
      remark: ''
    })
    setOpen(true)
  }

  async function openEdit(row: FileArea) {
    await loadBuckets()
    const bucketId = row.bucketId
    setEditing(row)
    setInitial({
      ...(typeof bucketId === 'number' ? { bucketId } : {}),
      appName: row.appName ?? '',
      areaName: row.areaName ?? '',
      ownerKey: row.ownerKey ?? '',
      sortIndex: row.sortIndex ?? null,
      remark: row.remark ?? ''
    })
    setOpen(true)
  }

  async function save(values: FileAreaSave) {
    if (locked.current) return
    locked.current = true
    setSaving(true)
    try {
      if (editing) await updateArea(editing.id, values)
      else await createArea(values)
      guard.clear()
      if (!editing && keep) setFormKey((key) => key + 1)
      else setOpen(false)
      message.success(editing ? ui('Message.SavedShort') : ui('Message.Created'))
      refresh()
    } catch {
      // 请求拦截器已提示失败。
    } finally {
      locked.current = false
      setSaving(false)
    }
  }

  function remove(row: FileArea) {
    const name = [row.appName, row.areaName, row.ownerKey].filter(Boolean).join(' / ')
    modal.confirm({
      cancelText: ui('Button.Cancel'),
      title: text('FileArea.Delete'),
      content: text('Bucket.DeleteConfirm', { name: name || row.id }),
      okText: ui('Button.Delete'),
      okButtonProps: { danger: true },
      onOk: async () => {
        await deleteArea(row.id)
        message.success(ui('Message.DeletedShort'))
        refresh()
      }
    })
  }

  const bucketOptions = buckets.map((bucket) => ({
    value: bucket.id,
    label: bucket.bucketName ?? String(bucket.id)
  }))

  return (
    <section className={cardStyles.page} aria-label={text('FileArea.Manage')}>
      {holder}
      <DataList<FileArea>
        {...list}
        stickyHeader
        columns={columns}
        filters={
          <div>
            <SearchBar
              {...filters}
              compact={mobile}
              placeholder={mobile ? ui('Button.Search') : text('FileArea.Search')}
              actions={
                <Button
                  type="primary"
                  data-action="create"
                  icon={<PlusOutlined aria-hidden />}
                  onClick={() => void openCreate()}
                >
                  {text('FileArea.Create')}
                </Button>
              }
            ></SearchBar>
          </div>
        }
        actionWidth={96}
        actions={(row, showLabels) => (
          <>
            <Tooltip title={ui('Button.Edit')}>
              <Button
                type="text"
                size="small"
                icon={<EditOutlined />}
                aria-label={ui('Button.Edit')}
                onClick={() => void openEdit(row)}
              >
                {showLabels ? ui('Button.Edit') : null}
              </Button>
            </Tooltip>
            <Tooltip title={ui('Button.Delete')}>
              <Button
                type="text"
                size="small"
                icon={<DeleteOutlined />}
                aria-label={ui('Button.Delete')}
                danger
                onClick={() => remove(row)}
              >
                {showLabels ? ui('Button.Delete') : null}
              </Button>
            </Tooltip>
          </>
        )}
        cardLabel={(row) => row.areaName || String(row.id)}
        cardClassName={[cardStyles.card, styles.card].join(' ')}
        cardContent={(row, actions) => (
          <MobileCards row={row} actions={actions} columns={columns} />
        )}
      />
      {open && (
        <EditorDrawer
          mobileDrawer
          title={editing ? text('FileArea.Edit') : text('FileArea.Create')}
          onCancel={() => {
            if (!locked.current) guard.cancel()
          }}
          saving={saving}
          formId="areas-editor"
          footerStart={
            !editing && <ContinueAdding checked={keep} onChange={setKeep} disabled={saving} />
          }
        >
          {failed && (
            <Alert
              type="warning"
              title={ui('Message.BucketsFailed')}
              action={
                <Button loading={loadingBuckets} onClick={() => void loadBuckets()}>
                  {ui('Button.TryAgain')}
                </Button>
              }
            />
          )}
          <Form<FileAreaSave>
            id="areas-editor"
            key={formKey}
            onValuesChange={guard.mark}
            layout="vertical"
            initialValues={initial ?? {}}
            disabled={saving}
            onFinish={(values) => void save(values)}
          >
            <Form.Item
              name="bucketId"
              label={text('Bucket.Title')}
              rules={[{ required: true, message: text('Bucket.Select') }]}
            >
              <Select
                loading={loadingBuckets}
                options={bucketOptions}
                placeholder={text('Bucket.Select')}
              />
            </Form.Item>
            <Form.Item name="appName" label={ui('Form.App')} rules={[byteRule(ui('Form.App'), 50)]}>
              <Input />
            </Form.Item>
            <Form.Item
              name="areaName"
              label={text('File.Area')}
              rules={[byteRule(text('File.Area'), 50)]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="ownerKey"
              label={text('File.Owner')}
              rules={[byteRule(text('File.Owner'), 100)]}
            >
              <Input />
            </Form.Item>
            <Form.Item name="sortIndex" label={text('File.Sort')}>
              <InputNumber
                className={styles.sortInput ?? ''}
                precision={0}
                placeholder={text('File.SortHint')}
              />
            </Form.Item>
            <Form.Item
              name="remark"
              label={text('File.Remark')}
              rules={[
                {
                  validator: (_, value: string | undefined) =>
                    value && textBytes(value) > 255
                      ? Promise.reject(
                          new Error(
                            text('FileArea.Bytes', { label: text('File.Remark'), max: 255 })
                          )
                        )
                      : Promise.resolve()
                }
              ]}
            >
              <Input.TextArea rows={3} placeholder={text('File.Optional')} />
            </Form.Item>
          </Form>
        </EditorDrawer>
      )}
    </section>
  )
}
