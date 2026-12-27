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
import { Button, Form, Input, InputNumber, Modal, Select, Switch, Tooltip, message } from 'antd'
import { DeleteOutlined, EditOutlined, PlusOutlined, StopOutlined } from '@ant-design/icons'
import { usePageTitle } from '@/branding'
import {
  createBucket,
  deactivateBucket,
  deleteBucket,
  pageBuckets,
  updateBucket
} from '@/api/File/File'
import type { Bucket, BucketSave } from '@/types/File/File'
import styles from './index.module.css'
import { textBytes, bucketKindOptions } from '@/resources/file'

function loadPage(
  request: {
    page: number
    size: number
    keyword: string
    bucketId?: number | undefined
  },
  signal: AbortSignal
) {
  return pageBuckets(request.page, request.size, request.keyword, signal)
}

export default function BucketPage() {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  const [modal, holder] = Modal.useModal()

  usePageTitle(text('Bucket.Title'))
  const { list, filters, refresh } = useFileList(loadPage, '/file/bucket')
  const columns = useDesktopColumns()
  const mobile = useMediaQuery('(max-width: 767px)')
  const [keep, setKeep] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<Bucket | null>(null)
  const [formKey, setFormKey] = useState(0)
  const guard = useEditGuard(() => setOpen(false), formKey)
  const locked = useRef(false)
  const [initial, setInitial] = useState<BucketSave>()

  function openCreate() {
    setKeep(false)
    setEditing(null)
    setInitial({
      bucketKind: 'Local',
      bucketName: '',
      bindDomain: '',
      sortIndex: null,
      remark: '',
      isActived: true
    })
    setOpen(true)
  }

  function openEdit(row: Bucket) {
    setEditing(row)
    setInitial({
      bucketKind: row.bucketKind ?? 'Local',
      bucketName: row.bucketName ?? '',
      bindDomain: row.bindDomain ?? '',
      sortIndex: row.sortIndex ?? null,
      remark: row.remark ?? '',
      isActived: row.isActived ?? true
    })
    setOpen(true)
  }

  async function save(values: BucketSave) {
    if (locked.current) return
    locked.current = true
    setSaving(true)
    try {
      if (editing) await updateBucket(editing.id, values)
      else await createBucket(values)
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

  function deactivate(row: Bucket) {
    modal.confirm({
      cancelText: ui('Button.Cancel'),
      title: text('Bucket.Disable'),
      content: text('Bucket.DisableConfirm', { name: row.bucketName ?? row.id }),
      okText: ui('Button.Disable'),
      onOk: async () => {
        await deactivateBucket(row.id)
        message.success(ui('Form.Disabled'))
        refresh()
      }
    })
  }

  function remove(row: Bucket) {
    modal.confirm({
      cancelText: ui('Button.Cancel'),
      title: text('Bucket.Delete'),
      content: text('Bucket.DeleteConfirm', { name: row.bucketName ?? row.id }),
      okText: ui('Button.Delete'),
      okButtonProps: { danger: true },
      onOk: async () => {
        await deleteBucket(row.id)
        message.success(ui('Message.DeletedShort'))
        refresh()
      }
    })
  }

  return (
    <section className={cardStyles.page} aria-label={text('Bucket.Manage')}>
      {holder}
      <DataList<Bucket>
        {...list}
        stickyHeader
        columns={columns}
        filters={
          <div>
            <SearchBar
              {...filters}
              compact={mobile}
              placeholder={mobile ? ui('Button.Search') : text('Bucket.Search')}
              actions={
                <Button
                  type="primary"
                  data-action="create"
                  icon={<PlusOutlined aria-hidden />}
                  onClick={openCreate}
                >
                  {text('Bucket.Create')}
                </Button>
              }
            ></SearchBar>
          </div>
        }
        actionWidth={132}
        actions={(row, showLabels) => (
          <>
            <Tooltip title={ui('Button.Edit')}>
              <Button
                type="text"
                size="small"
                icon={<EditOutlined />}
                aria-label={ui('Button.Edit')}
                onClick={() => openEdit(row)}
              >
                {showLabels ? ui('Button.Edit') : null}
              </Button>
            </Tooltip>
            <Tooltip title={ui('Button.Disable')}>
              <Button
                type="text"
                size="small"
                icon={<StopOutlined />}
                aria-label={ui('Button.Disable')}
                disabled={row.isActived === false}
                onClick={() => deactivate(row)}
              >
                {showLabels ? ui('Button.Disable') : null}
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
        cardLabel={(row) => row.bucketName || String(row.id)}
        cardClassName={[cardStyles.card, styles.card].join(' ')}
        cardContent={(row, actions) => (
          <MobileCards row={row} actions={actions} columns={columns} />
        )}
      />
      {open && (
        <EditorDrawer
          mobileDrawer
          title={editing ? text('Bucket.Edit') : text('Bucket.Create')}
          onCancel={() => {
            if (!locked.current) guard.cancel()
          }}
          saving={saving}
          formId="buckets-editor"
          footerStart={
            !editing && <ContinueAdding checked={keep} onChange={setKeep} disabled={saving} />
          }
        >
          <Form<BucketSave>
            id="buckets-editor"
            key={formKey}
            onValuesChange={guard.mark}
            layout="vertical"
            initialValues={initial ?? {}}
            disabled={saving}
            onFinish={(values) => void save(values)}
          >
            <Form.Item
              name="bucketName"
              label={text('Bucket.Name')}
              rules={[{ required: true, min: 2, max: 50, message: text('Bucket.Length') }]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="bucketKind"
              label={text('Bucket.Kind')}
              rules={[{ required: true, message: text('Bucket.SelectKind') }]}
            >
              <Select options={bucketKindOptions(text)} placeholder={text('Bucket.SelectKind')} />
            </Form.Item>
            <Form.Item
              name="bindDomain"
              label={text('Bucket.Domain')}
              rules={[{ required: true, max: 100, message: text('Bucket.EnterDomain') }]}
            >
              <Input dir="ltr" placeholder={text('Bucket.Example')} />
            </Form.Item>
            <Form.Item name="sortIndex" label={text('File.Sort')}>
              <InputNumber
                className={styles.sortInput ?? ''}
                precision={0}
                placeholder={text('File.SortHint')}
              />
            </Form.Item>
            <Form.Item name="isActived" label={ui('Button.Enable')} valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item
              name="remark"
              label={text('File.Remark')}
              rules={[
                {
                  validator: (_, value: string | undefined) =>
                    value && textBytes(value) > 250
                      ? Promise.reject(
                          new Error(
                            text('FileArea.Bytes', { label: text('File.Remark'), max: 250 })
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
