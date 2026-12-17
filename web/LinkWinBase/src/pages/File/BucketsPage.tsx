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
  Switch,
  Table,
  Tooltip,
  message
} from 'antd'
import type { TableColumnsType } from 'antd'
import {
  DeleteOutlined,
  EditOutlined,
  InboxOutlined,
  PlusOutlined,
  StopOutlined
} from '@ant-design/icons'
import DataListLayout from '@/components/DataListLayout'
import { usePageTitle } from '@/branding'
import { useTableViewport } from '../Crud/useTableViewport'
import {
  bucketKindLabel,
  bucketKindOptions,
  createBucket,
  deactivateBucket,
  deleteBucket,
  formatUtcLocal,
  pageBuckets,
  updateBucket,
  type Bucket,
  type BucketSave
} from '@/api/file'
import styles from '../Crud/Crud.module.css'

function remarkBytes(value: string) {
  let size = 0
  for (const char of value.trim()) size += char.charCodeAt(0) <= 0x7f ? 1 : 2
  return size
}

function loadPage(request: {
  page: number
  size: number
  keyword: string
  bucketId?: number | undefined
}) {
  return pageBuckets(request.page, request.size, request.keyword)
}

export default function BucketsPage() {
  usePageTitle('存储桶')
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
  const [editing, setEditing] = useState<Bucket | null>(null)
  const [form] = Form.useForm<BucketSave>()

  function openCreate() {
    setEditing(null)
    form.setFieldsValue({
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
    form.setFieldsValue({
      bucketKind: row.bucketKind ?? 'Local',
      bucketName: row.bucketName ?? '',
      bindDomain: row.bindDomain ?? '',
      sortIndex: row.sortIndex ?? null,
      remark: row.remark ?? '',
      isActived: row.isActived ?? true
    })
    setOpen(true)
  }

  async function save() {
    const values = await form.validateFields()
    setSaving(true)
    try {
      if (editing) await updateBucket(editing.id, values)
      else await createBucket(values)
      setOpen(false)
      message.success(editing ? '已保存' : '已创建')
      setVersion((current) => current + 1)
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
      okText: '停用',
      onOk: async () => {
        await deactivateBucket(row.id)
        message.success('已停用')
        setVersion((current) => current + 1)
      }
    })
  }

  function remove(row: Bucket) {
    Modal.confirm({
      title: '删除存储桶',
      content: `将标记「${row.bucketName}」为已删除。`,
      okText: '删除',
      okButtonProps: { danger: true },
      onOk: async () => {
        await deleteBucket(row.id)
        message.success('已删除')
        setVersion((current) => current + 1)
      }
    })
  }

  const columns: TableColumnsType<Bucket> = [
    { title: 'ID', dataIndex: 'id', width: 80, fixed: 'left' },
    { title: '存储桶名称', dataIndex: 'bucketName', width: 180, ellipsis: true, fixed: 'left' },
    {
      title: '存储类型',
      dataIndex: 'bucketKind',
      width: 120,
      render: (value?: string) => bucketKindLabel(value)
    },
    { title: '排序', dataIndex: 'sortIndex', width: 80 },
    { title: '绑定域名', dataIndex: 'bindDomain', width: 280, ellipsis: true },
    { title: '备注', dataIndex: 'remark', width: 160, ellipsis: true },
    {
      title: '启用',
      dataIndex: 'isActived',
      width: 80,
      render: (value?: boolean) => (value === false ? '否' : '是')
    },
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
      width: 132,
      fixed: 'right',
      align: 'center',
      className: styles.actionColumn ?? '',
      render: (_, row) => (
        <Space size={4}>
          <Tooltip title="编辑">
            <Button
              type="text"
              size="small"
              className={styles.editButton ?? ''}
              icon={<EditOutlined />}
              aria-label="编辑"
              onClick={() => openEdit(row)}
            />
          </Tooltip>
          <Tooltip title="停用">
            <Button
              type="text"
              size="small"
              className={styles.editButton ?? ''}
              icon={<StopOutlined />}
              aria-label="停用"
              disabled={row.isActived === false}
              onClick={() => deactivate(row)}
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

  return (
    <section className={styles.page ?? ''} aria-label="存储桶管理">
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
              placeholder="存储桶名称、存储类型、域名或备注"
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
                onClick={openCreate}
              >
                添加存储桶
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
        title={editing ? '编辑存储桶' : '添加存储桶'}
        open={open}
        confirmLoading={saving}
        onCancel={() => setOpen(false)}
        onOk={() => void save()}
        destroyOnHidden
      >
        <Form form={form} layout="vertical">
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
          <div className={styles.formPair ?? ''}>
            <Form.Item className={styles.sortField ?? ''} name="sortIndex" label="排序">
              <InputNumber
                className={styles.sortInput ?? ''}
                precision={0}
                placeholder="数字越小越靠前"
              />
            </Form.Item>
            <Form.Item
              className={styles.activeField ?? ''}
              name="isActived"
              label="启用"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>
          </div>
          <Form.Item
            name="remark"
            label="备注"
            rules={[
              {
                validator: (_, value: string | undefined) =>
                  value && remarkBytes(value) > 250
                    ? Promise.reject(new Error('备注不能超过 250 个字节'))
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
