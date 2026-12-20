import useLanguage from '@shared/i18n/useLanguage'
import SearchBar from '@shared/components/SearchBar'
import { useFileList } from '@/hooks/useFileList'
import DataList from '@shared/components/DataList'
import EditorDrawer from '@shared/components/EditorDrawer'
import useMediaQuery from '@shared/components/useMediaQuery'
import ContinueAdding from '@shared/components/ContinueAdding'
import cardStyles from '../Crud/RecordCard.module.css'
import { useDesktopColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import { useState } from 'react'
import { Button, Form, Input, InputNumber, Modal, Select, Tooltip, message } from 'antd'
import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import { usePageTitle } from '@/branding'
import { createArea, deleteArea, listBuckets, pageAreas, updateArea } from '@/api/file'
import type { Bucket, FileArea, FileAreaSave } from '@/types/file'
import styles from './index.module.css'
import { textBytes } from '@/resources/file'

function byteRule(label: string, max: number) {
  return {
    validator: (_: unknown, value: string | undefined) => {
      const text = value?.trim() ?? ''
      if (!text) return Promise.reject(new Error(`请填写${label}`))
      return textBytes(text) > max
        ? Promise.reject(new Error(`${label}不能超过 ${max} 个字节`))
        : Promise.resolve()
    }
  }
}

function loadPage(request: {
  page: number
  size: number
  keyword: string
  bucketId?: number | undefined
}) {
  return pageAreas(request.page, request.size, request.keyword)
}

export default function AreasPage() {
  const { ui } = useLanguage()
  usePageTitle('文件夹')
  const { list, filters, refresh } = useFileList(loadPage)
  const columns = useDesktopColumns()
  const mobile = useMediaQuery('(max-width: 767px)')
  const [keep, setKeep] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<FileArea | null>(null)
  const [buckets, setBuckets] = useState<Bucket[]>([])
  const [formKey, setFormKey] = useState(0)
  const [initial, setInitial] = useState<Partial<FileAreaSave>>()

  async function loadBuckets() {
    try {
      const items = await listBuckets()
      setBuckets(items)
      return items
    } catch {
      setBuckets([])
      return []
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
    setSaving(true)
    try {
      if (editing) await updateArea(editing.id, values)
      else await createArea(values)
      if (!editing && keep) setFormKey((key) => key + 1)
      else setOpen(false)
      message.success(editing ? ui('Message.SavedShort') : ui('Message.Created'))
      refresh()
    } catch {
      // 请求拦截器已提示失败。
    } finally {
      setSaving(false)
    }
  }

  function remove(row: FileArea) {
    const name = [row.appName, row.areaName, row.ownerKey].filter(Boolean).join(' / ')
    Modal.confirm({
      title: '删除文件夹',
      content: `将标记「${name || row.id}」为已删除。`,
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
    <section className={cardStyles.page} aria-label="文件夹管理">
      <DataList<FileArea>
        {...list}
        stickyHeader
        columns={columns}
        filters={
          <div>
            <SearchBar
              {...filters}
              compact={mobile}
              placeholder={mobile ? ui('Button.Search') : '存储桶、应用、区域、归属或备注'}
              actions={
                <Button
                  type="primary"
                  data-action="create"
                  icon={<PlusOutlined aria-hidden />}
                  onClick={() => void openCreate()}
                >
                  添加文件夹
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
          title={editing ? '编辑文件夹' : '添加文件夹'}
          onCancel={() => setOpen(false)}
          saving={saving}
          formId="areas-editor"
          footerStart={
            !editing && <ContinueAdding checked={keep} onChange={setKeep} disabled={saving} />
          }
        >
          <Form<FileAreaSave>
            id="areas-editor"
            key={formKey}
            layout="vertical"
            initialValues={initial ?? {}}
            disabled={saving}
            onFinish={(values) => void save(values)}
          >
            <Form.Item
              name="bucketId"
              label="存储桶"
              rules={[{ required: true, message: '请选择存储桶' }]}
            >
              <Select options={bucketOptions} placeholder="请选择存储桶" />
            </Form.Item>
            <Form.Item name="appName" label={ui('Form.App')} rules={[byteRule('应用', 50)]}>
              <Input />
            </Form.Item>
            <Form.Item name="areaName" label="区域" rules={[byteRule('区域', 50)]}>
              <Input />
            </Form.Item>
            <Form.Item name="ownerKey" label="归属" rules={[byteRule('归属', 100)]}>
              <Input />
            </Form.Item>
            <Form.Item name="sortIndex" label="排序">
              <InputNumber
                className={styles.sortInput ?? ''}
                precision={0}
                placeholder="数字越小越靠前"
              />
            </Form.Item>
            <Form.Item
              name="remark"
              label="备注"
              rules={[
                {
                  validator: (_, value: string | undefined) =>
                    value && textBytes(value) > 255
                      ? Promise.reject(new Error('备注不能超过 255 个字节'))
                      : Promise.resolve()
                }
              ]}
            >
              <Input.TextArea rows={3} placeholder="选填" />
            </Form.Item>
          </Form>
        </EditorDrawer>
      )}
    </section>
  )
}
