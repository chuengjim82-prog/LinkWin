import { useEffect, useMemo, useState } from 'react'
import {
  Button,
  Empty,
  Form,
  Input,
  InputNumber,
  Modal,
  Pagination,
  Progress,
  Select,
  Space,
  Table,
  Tooltip,
  message
} from 'antd'
import type { TableColumnsType } from 'antd'
import {
  CopyOutlined,
  DeleteOutlined,
  DownloadOutlined,
  InboxOutlined,
  UploadOutlined
} from '@ant-design/icons'
import DataListLayout from '@/components/DataListLayout'
import { usePageTitle } from '@/branding'
import { captureRequestSession } from '@/auth/session'
import {
  abortUpload,
  completeUpload,
  deleteFile,
  downloadFile,
  formatUtcLocal,
  initiateUpload,
  listBuckets,
  pageFiles,
  uploadChunk,
  uploadFile,
  type Bucket,
  type FileRow,
  type UploadMeta
} from '@/api/file'
import styles from '../Crud/Crud.module.css'

const DIRECT_LIMIT = 8 * 1024 * 1024
const CHUNK_SIZE = 2 * 1024 * 1024

function formatSize(size?: number) {
  if (size == null) return ''
  if (size < 1024) return `${size} B`
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`
  return `${(size / 1024 / 1024).toFixed(1)} MB`
}

export default function FilesPage() {
  usePageTitle('文件列表')
  const [buckets, setBuckets] = useState<Bucket[]>([])
  const [draftBucketId, setDraftBucketId] = useState<number>()
  const [bucketId, setBucketId] = useState<number>()
  const [draft, setDraft] = useState('')
  const [keyword, setKeyword] = useState('')
  const [page, setPage] = useState(1)
  const [size, setSize] = useState(20)
  const [version, setVersion] = useState(0)
  const request = useMemo(
    () => ({ page, size, keyword, bucketId, version }),
    [page, size, keyword, bucketId, version]
  )
  const [loadResult, setLoadResult] = useState<{
    request: typeof request
    rows: FileRow[]
    total: number
  }>()
  const loading = loadResult?.request !== request
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const rows = loadResult?.request === request ? loadResult.rows : []
  const total = loadResult?.request === request ? loadResult.total : 0
  const [open, setOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [percent, setPercent] = useState(0)
  const [file, setFile] = useState<File | null>(null)
  const [form] = Form.useForm<UploadMeta>()

  useEffect(() => {
    let cancelled = false
    listBuckets()
      .then((data) => {
        if (!cancelled) setBuckets(data)
      })
      .catch(() => {
        if (!cancelled) setBuckets([])
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    let cancelled = false
    pageFiles(request.page, request.size, request.keyword, request.bucketId)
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

  async function uploadDirect(meta: UploadMeta, selected: File) {
    setPercent(40)
    await uploadFile(meta, selected)
    setPercent(100)
  }

  async function uploadChunked(meta: UploadMeta, selected: File) {
    const initiated = await initiateUpload(meta, selected, CHUNK_SIZE)
    try {
      for (let index = 0; index < initiated.totalChunks; index += 1) {
        const start = index * initiated.chunkSize
        await uploadChunk(
          initiated.sessionKey,
          index + 1,
          selected.slice(start, start + initiated.chunkSize),
          selected.name
        )
        setPercent(Math.round(((index + 1) / initiated.totalChunks) * 100))
      }
      await completeUpload(initiated.sessionKey)
    } catch (error) {
      await abortUpload(initiated.sessionKey).catch(() => undefined)
      throw error
    }
  }

  async function submit() {
    const values = await form.validateFields()
    if (!file) {
      message.warning('请选择文件')
      return
    }
    setUploading(true)
    setPercent(0)
    try {
      if (file.size > DIRECT_LIMIT) await uploadChunked(values, file)
      else await uploadDirect(values, file)
      message.success('上传完成')
      setOpen(false)
      setFile(null)
      setVersion((current) => current + 1)
    } catch {
      // 请求拦截器已提示失败。
    } finally {
      setUploading(false)
    }
  }

  function remove(row: FileRow) {
    const session = captureRequestSession()
    const deleterNic =
      session.record?.status === 'authenticated' ? session.record.user.nickName : '文件服务'
    Modal.confirm({
      title: '删除文件',
      content: `删除「${row.fileNameO}」的存储内容，并标记记录为已删除。`,
      okText: '删除',
      okButtonProps: { danger: true },
      onOk: async () => {
        await deleteFile(row.id, deleterNic)
        message.success('已删除')
        setVersion((current) => current + 1)
      }
    })
  }

  async function download(row: FileRow) {
    try {
      const blob = await downloadFile(row.id)
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = row.fileNameO || 'file'
      link.click()
      URL.revokeObjectURL(url)
    } catch {
      // 下载失败时拦截器或下载函数已提示。
    }
  }

  const columns: TableColumnsType<FileRow> = [
    { title: 'ID', dataIndex: 'id', width: 80 },
    { title: '原文件名', dataIndex: 'fileNameO', ellipsis: true },
    { title: '存储桶', dataIndex: 'bucketName', width: 140 },
    { title: '应用', dataIndex: 'appName', width: 120 },
    { title: '区域', dataIndex: 'areaName', width: 100 },
    { title: '归属', dataIndex: 'ownerKey', width: 120 },
    { title: '大小', dataIndex: 'fileSize', width: 100, render: formatSize },
    {
      title: '创建时间',
      dataIndex: 'createTime',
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
          <Tooltip title="下载">
            <Button
              type="text"
              size="small"
              className={styles.editButton ?? ''}
              icon={<DownloadOutlined />}
              aria-label="下载"
              onClick={() => void download(row)}
            />
          </Tooltip>
          <Tooltip title={row.fileUrl ? '复制地址' : '暂无访问地址'}>
            <span>
              <Button
                type="text"
                size="small"
                className={styles.editButton ?? ''}
                icon={<CopyOutlined />}
                aria-label="复制地址"
                disabled={!row.fileUrl}
                onClick={() => {
                  if (!row.fileUrl) return
                  void navigator.clipboard.writeText(row.fileUrl)
                  message.success('已复制访问地址')
                }}
              />
            </span>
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

  return (
    <section className={styles.page ?? ''} aria-label="文件管理">
      <DataListLayout
        loading={loading}
        filters={
          <form
            className={styles.searchBar ?? ''}
            onSubmit={(event) => {
              event.preventDefault()
              setKeyword(draft)
              setBucketId(draftBucketId)
              setPage(1)
            }}
          >
            <Select
              allowClear
              placeholder="全部存储桶"
              style={{ width: 200 }}
              value={draftBucketId}
              options={buckets.map((item) => ({ value: item.id, label: item.bucketName }))}
              onChange={(value) => setDraftBucketId(value)}
            />
            <Input
              className={styles.keywordInput ?? ''}
              aria-label="关键字"
              allowClear
              placeholder="文件名、应用、归属或存储桶"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <div className={styles.searchActions ?? ''}>
              <Button
                onClick={() => {
                  setDraft('')
                  setKeyword('')
                  setDraftBucketId(undefined)
                  setBucketId(undefined)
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
          <Button
            type="primary"
            icon={<UploadOutlined />}
            onClick={() => {
              setPercent(0)
              setFile(null)
              setOpen(true)
            }}
          >
            上传文件
          </Button>
        }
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
            scroll={{ x: 'max-content' }}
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
        title="上传文件"
        open={open}
        confirmLoading={uploading}
        onCancel={() => {
          if (!uploading) setOpen(false)
        }}
        onOk={() => void submit()}
        destroyOnHidden
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ appName: 'LinkWin', areaName: 'default', ownerKey: 'file', ownerId: 1 }}
        >
          <Form.Item
            name="bucketName"
            label="存储桶"
            rules={[{ required: true, message: '请选择存储桶' }]}
          >
            <Select
              options={buckets.map((item) => ({ value: item.bucketName, label: item.bucketName }))}
            />
          </Form.Item>
          <Form.Item name="appName" label="应用" rules={[{ required: true, max: 100 }]}>
            <Input />
          </Form.Item>
          <Form.Item name="areaName" label="区域" rules={[{ required: true, max: 50 }]}>
            <Input />
          </Form.Item>
          <Form.Item name="ownerKey" label="归属键" rules={[{ required: true, max: 100 }]}>
            <Input />
          </Form.Item>
          <Form.Item
            name="ownerId"
            label="归属编号"
            rules={[{ required: true, type: 'number', min: 1 }]}
          >
            <InputNumber style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item label="文件" required>
            <input type="file" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
          </Form.Item>
          {uploading && <Progress percent={percent} />}
        </Form>
      </Modal>
    </section>
  )
}
