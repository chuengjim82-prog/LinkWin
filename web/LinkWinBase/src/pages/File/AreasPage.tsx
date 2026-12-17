import { usePagedResult } from '@shared/hooks/usePagedResult'
import { useMemo, useState } from 'react'
import {
  Button,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Pagination,
  Select,
  Space,
  Table,
  Tooltip,
  message
} from 'antd'
import type { TableColumnsType } from 'antd'
import { DeleteOutlined, EditOutlined, InboxOutlined, PlusOutlined } from '@ant-design/icons'
import DataListLayout from '@/components/DataListLayout'
import { usePageTitle } from '@/branding'
import { useTableViewport } from '../Crud/useTableViewport'
import {
  createArea,
  deleteArea,
  formatUtcLocal,
  listBuckets,
  pageAreas,
  updateArea,
  type Bucket,
  type FileArea,
  type FileAreaSave
} from '@/api/file'
import styles from '../Crud/Crud.module.css'

function textBytes(value: string) {
  let size = 0
  for (const char of value.trim()) size += char.charCodeAt(0) <= 0x7f ? 1 : 2
  return size
}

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
  usePageTitle('文件夹')
  const [draft, setDraft] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(20)
  const [version, setVersion] = useState(0)
  const request = useMemo(() => ({ page, size, keyword, version }), [page, size, keyword, version])
  const { rows, total, loading, error } = usePagedResult(request, loadPage, setPage)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<FileArea | null>(null)
  const [buckets, setBuckets] = useState<Bucket[]>([])
  const [form] = Form.useForm<FileAreaSave>()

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
    setEditing(null)
    form.setFieldsValue({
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
    form.setFieldsValue({
      ...(typeof bucketId === 'number' ? { bucketId } : {}),
      appName: row.appName ?? '',
      areaName: row.areaName ?? '',
      ownerKey: row.ownerKey ?? '',
      sortIndex: row.sortIndex ?? null,
      remark: row.remark ?? ''
    })
    setOpen(true)
  }

  async function save() {
    const values = await form.validateFields()
    setSaving(true)
    try {
      if (editing) await updateArea(editing.id, values)
      else await createArea(values)
      setOpen(false)
      message.success(editing ? '已保存' : '已创建')
      setVersion((current) => current + 1)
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
      okText: '删除',
      okButtonProps: { danger: true },
      onOk: async () => {
        await deleteArea(row.id)
        message.success('已删除')
        setVersion((current) => current + 1)
      }
    })
  }

  const columns: TableColumnsType<FileArea> = [
    { title: 'ID', dataIndex: 'id', width: 80, fixed: 'left' },
    { title: '存储桶', dataIndex: 'bucketName', width: 160, ellipsis: true },
    { title: '应用', dataIndex: 'appName', width: 140, ellipsis: true },
    { title: '区域', dataIndex: 'areaName', width: 140, ellipsis: true },
    { title: '归属', dataIndex: 'ownerKey', width: 160, ellipsis: true },
    { title: '排序', dataIndex: 'sortIndex', width: 80 },
    { title: '备注', dataIndex: 'remark', width: 180, ellipsis: true },
    { title: '创建人', dataIndex: 'creatorNic', width: 120, ellipsis: true },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      width: 180,
      render: (value?: string) => formatUtcLocal(value)
    },
    { title: '更新人', dataIndex: 'updaterNic', width: 120, ellipsis: true },
    {
      title: '更新时间',
      dataIndex: 'updateTime',
      width: 180,
      render: (value?: string) => formatUtcLocal(value)
    },
    {
      title: '操作',
      key: 'actions',
      width: 96,
      fixed: 'right',
      className: styles.actionColumn ?? '',
      render: (_, row) => (
        <Space size={0}>
          <Tooltip title="编辑">
            <Button
              type="text"
              size="small"
              className={styles.editButton ?? ''}
              icon={<EditOutlined />}
              aria-label="编辑"
              onClick={() => void openEdit(row)}
            />
          </Tooltip>
          <Tooltip title="删除">
            <Button
              type="text"
              size="small"
              className={styles.deleteButton ?? ''}
              icon={<DeleteOutlined />}
              aria-label="删除"
              danger
              onClick={() => remove(row)}
            />
          </Tooltip>
        </Space>
      )
    }
  ]
  const tableWidth = columns.reduce((width, column) => width + Number(column.width ?? 0), 0)
  const { viewportRef, scrollbarRef, scrollWidth, isOverflowing } = useTableViewport(
    tableWidth,
    rows
  )
  const bucketOptions = buckets.map((bucket) => ({
    value: bucket.id,
    label: bucket.bucketName ?? String(bucket.id)
  }))

  return (
    <section className={styles.page ?? ''} aria-label="文件夹管理">
      <DataListLayout
        loading={loading}
        filters={
          <form
            className={styles.searchBar ?? ''}
            onSubmit={(event) => {
              event.preventDefault()
              setKeyword(draft)
              setPage(1)
            }}
          >
            <Input
              className={styles.keywordInput ?? ''}
              aria-label="关键字"
              allowClear
              placeholder="存储桶、应用、区域、归属或备注"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <div className={styles.searchActions ?? ''}>
              <Button type="primary" data-action="query" htmlType="submit">
                查询
              </Button>
              <Button
                onClick={() => {
                  setDraft('')
                  setKeyword('')
                  setPage(1)
                }}
              >
                重置
              </Button>
              <Button
                type="primary"
                data-action="create"
                icon={<PlusOutlined />}
                onClick={() => void openCreate()}
              >
                添加文件夹
              </Button>
            </div>
          </form>
        }
        tableViewportRef={viewportRef}
        table={
          <Table
            className={styles.resultTable ?? ''}
            rowKey="id"
            columns={columns}
            dataSource={rows}
            rowClassName={(row) => (row.id === selectedId ? (styles.selectedRow ?? '') : '')}
            onRow={(row) => ({
              onClick: () => setSelectedId(row.id),
              'aria-selected': row.id === selectedId
            })}
            pagination={false}
            tableLayout="fixed"
            scroll={{ x: tableWidth }}
            locale={{
              emptyText: (
                <Empty
                  image={<InboxOutlined className={styles.emptyImage} />}
                  description={
                    error ? (
                      <span role="alert">
                        {error} <Button onClick={() => setVersion((v) => v + 1)}>重新加载</Button>
                      </span>
                    ) : (
                      '暂无数据'
                    )
                  }
                />
              )
            }}
          />
        }
        horizontalScrollbar={
          <div
            ref={scrollbarRef}
            className={styles.horizontalScroll ?? ''}
            data-overflow={isOverflowing}
            role="region"
            aria-label="表格横向滚动"
            tabIndex={isOverflowing ? 0 : -1}
          >
            <div className={styles.horizontalScrollContent ?? ''} style={{ width: scrollWidth }} />
          </div>
        }
        pagination={
          total > 0 ? (
            <Pagination
              size="small"
              current={page}
              pageSize={size}
              total={total}
              showSizeChanger
              showQuickJumper
              showTotal={(count, range) => `第 ${range[0]}–${range[1]} 条 / 总共 ${count} 条`}
              onChange={(nextPage, nextSize) => {
                setPage(nextPage)
                setSize(nextSize)
              }}
            />
          ) : (
            <span />
          )
        }
      />
      <Modal
        title={editing ? '编辑文件夹' : '添加文件夹'}
        open={open}
        confirmLoading={saving}
        onCancel={() => setOpen(false)}
        onOk={() => void save()}
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="bucketId"
            label="存储桶"
            rules={[{ required: true, message: '请选择存储桶' }]}
          >
            <Select options={bucketOptions} placeholder="请选择存储桶" />
          </Form.Item>
          <Form.Item name="appName" label="应用" rules={[byteRule('应用', 50)]}>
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
      </Modal>
    </section>
  )
}
