import { useEffect, useMemo, useState } from 'react'
import { Button, Empty, Form, Input, Modal, Pagination, Space, Table, message } from 'antd'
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
import {
  createBucket,
  disableBucket,
  pageBuckets,
  purgeBucket,
  updateBucket,
  type Bucket
} from '@/api/file'
import styles from '../Crud/Crud.module.css'

export default function BucketsPage() {
  usePageTitle('存储桶')
  const [draft, setDraft] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(20)
  const [version, setVersion] = useState(0)
  const request = useMemo(() => ({ page, size, keyword, version }), [page, size, keyword, version])
  const [loadResult, setLoadResult] = useState<{
    request: typeof request
    rows: Bucket[]
    total: number
  }>()
  const loading = loadResult?.request !== request
  const rows = loadResult?.request === request ? loadResult.rows : []
  const total = loadResult?.request === request ? loadResult.total : 0
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState<Bucket | null>(null)
  const [form] = Form.useForm<{ bucketName: string; bindDomain: string }>()

  useEffect(() => {
    let cancelled = false
    pageBuckets(request.page, request.size, request.keyword)
      .then((data) => {
        if (!cancelled) setLoadResult({ request, rows: data.items, total: data.total })
      })
      .catch(() => {
        if (!cancelled) setLoadResult({ request, rows: [], total: 0 })
      })
    return () => {
      cancelled = true
    }
  }, [request])

  function openCreate() {
    setEditing(null)
    form.setFieldsValue({ bucketName: '', bindDomain: '' })
    setOpen(true)
  }

  function openEdit(row: Bucket) {
    setEditing(row)
    form.setFieldsValue({ bucketName: row.bucketName ?? '', bindDomain: row.bindDomain ?? '' })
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

  function remove(row: Bucket, purge: boolean) {
    Modal.confirm({
      title: purge ? '物理删除存储桶' : '停用存储桶',
      content: purge
        ? `将从数据库删除「${row.bucketName}」。桶内仍有文件时会拒绝。`
        : `将标记「${row.bucketName}」为已删除。`,
      okText: purge ? '删除' : '停用',
      okButtonProps: { danger: true },
      onOk: async () => {
        if (purge) await purgeBucket(row.id)
        else await disableBucket(row.id)
        message.success(purge ? '已删除' : '已停用')
        setVersion((current) => current + 1)
      }
    })
  }

  const columns: TableColumnsType<Bucket> = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: '存储桶名称', dataIndex: 'bucketName', ellipsis: true },
    { title: '绑定域名', dataIndex: 'bindDomain', ellipsis: true },
    {
      title: '创建时间',
      dataIndex: 'createTime',
      width: 180,
      render: (value?: string) => (value ? new Date(value).toLocaleString('zh-CN') : '')
    },
    {
      title: '操作',
      width: 220,
      render: (_, row) => (
        <Space>
          <Button type="link" icon={<EditOutlined />} onClick={() => openEdit(row)}>
            编辑
          </Button>
          <Button type="link" icon={<StopOutlined />} onClick={() => remove(row, false)}>
            停用
          </Button>
          <Button type="link" danger icon={<DeleteOutlined />} onClick={() => remove(row, true)}>
            删除
          </Button>
        </Space>
      )
    }
  ]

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
              placeholder="存储桶名称或绑定域名"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <div className={styles.searchActions ?? ''}>
              <Button
                onClick={() => {
                  setDraft('')
                  setKeyword('')
                  setPage(1)
                }}
              >
                重置
              </Button>
              <Button type="primary" htmlType="submit">
                查询
              </Button>
            </div>
          </form>
        }
        toolbar={
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
            添加存储桶
          </Button>
        }
        table={
          <Table
            className={styles.resultTable ?? ''}
            rowKey="id"
            columns={columns}
            dataSource={rows}
            pagination={false}
            locale={{
              emptyText: (
                <Empty
                  image={<InboxOutlined className={styles.emptyImage} />}
                  description="暂无数据"
                />
              )
            }}
          />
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
            name="bindDomain"
            label="绑定域名"
            rules={[{ required: true, max: 100, message: '请填写绑定域名' }]}
          >
            <Input placeholder="例如 files.example.com" />
          </Form.Item>
        </Form>
      </Modal>
    </section>
  )
}
