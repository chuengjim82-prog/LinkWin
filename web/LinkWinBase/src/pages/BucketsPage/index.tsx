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
import { Button, Form, Input, InputNumber, Modal, Select, Switch, Tooltip, message } from 'antd'
import { DeleteOutlined, EditOutlined, PlusOutlined, StopOutlined } from '@ant-design/icons'
import { usePageTitle } from '@/branding'
import { createBucket, deactivateBucket, deleteBucket, pageBuckets, updateBucket } from '@/api/file'
import type { Bucket, BucketSave } from '@/types/file'
import styles from './index.module.css'
import { textBytes, bucketKindOptions } from '@/resources/file'

function loadPage(request: {
  page: number
  size: number
  keyword: string
  bucketId?: number | undefined
}) {
  return pageBuckets(request.page, request.size, request.keyword)
}

export default function BucketsPage() {
  const { ui } = useLanguage()
  usePageTitle('存储桶')
  const { list, filters, refresh } = useFileList(loadPage)
  const columns = useDesktopColumns()
  const mobile = useMediaQuery('(max-width: 767px)')
  const [keep, setKeep] = useState(false)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<Bucket | null>(null)
  const [formKey, setFormKey] = useState(0)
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
    setSaving(true)
    try {
      if (editing) await updateBucket(editing.id, values)
      else await createBucket(values)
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

  function deactivate(row: Bucket) {
    Modal.confirm({
      title: '停用存储桶',
      content: `将停用「${row.bucketName}」。`,
      okText: ui('Button.Disable'),
      onOk: async () => {
        await deactivateBucket(row.id)
        message.success(ui('Form.Disabled'))
        refresh()
      }
    })
  }

  function remove(row: Bucket) {
    Modal.confirm({
      title: '删除存储桶',
      content: `将标记「${row.bucketName}」为已删除。`,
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
    <section className={cardStyles.page} aria-label="存储桶管理">
      <DataList<Bucket>
        {...list}
        stickyHeader
        columns={columns}
        filters={
          <div>
            <SearchBar
              {...filters}
              compact={mobile}
              placeholder={mobile ? ui('Button.Search') : '存储桶名称、存储类型、域名或备注'}
              actions={
                <Button
                  type="primary"
                  data-action="create"
                  icon={<PlusOutlined aria-hidden />}
                  onClick={openCreate}
                >
                  添加存储桶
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
          title={editing ? '编辑存储桶' : '添加存储桶'}
          onCancel={() => setOpen(false)}
          saving={saving}
          formId="buckets-editor"
          footerStart={
            !editing && <ContinueAdding checked={keep} onChange={setKeep} disabled={saving} />
          }
        >
          <Form<BucketSave>
            id="buckets-editor"
            key={formKey}
            layout="vertical"
            initialValues={initial ?? {}}
            disabled={saving}
            onFinish={(values) => void save(values)}
          >
            <Form.Item
              name="bucketName"
              label="存储桶名称"
              rules={[{ required: true, min: 2, max: 50, message: '长度为 2 到 50 个字符' }]}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="bucketKind"
              label="存储类型"
              rules={[{ required: true, message: '请选择存储类型' }]}
            >
              <Select options={[...bucketKindOptions]} placeholder="请选择存储类型" />
            </Form.Item>
            <Form.Item
              name="bindDomain"
              label="绑定域名"
              rules={[{ required: true, max: 100, message: '请填写绑定域名' }]}
            >
              <Input placeholder="例如 files.example.com" />
            </Form.Item>
            <Form.Item name="sortIndex" label="排序">
              <InputNumber
                className={styles.sortInput ?? ''}
                precision={0}
                placeholder="数字越小越靠前"
              />
            </Form.Item>
            <Form.Item name="isActived" label={ui('Button.Enable')} valuePropName="checked">
              <Switch />
            </Form.Item>
            <Form.Item
              name="remark"
              label="备注"
              rules={[
                {
                  validator: (_, value: string | undefined) =>
                    value && textBytes(value) > 250
                      ? Promise.reject(new Error('备注不能超过 250 个字节'))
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
