import ContinueAdding from '@shared/components/ContinueAdding'
import { loadAll } from '@/api/loadAll'
import { usePagedList } from '@/components/usePagedList'
import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Button,
  Empty,
  Form,
  Input,
  Modal,
  Pagination,
  Popconfirm,
  Select,
  Space,
  Spin,
  Switch,
  Table,
  Tooltip,
  message
} from 'antd'
import {
  DeleteOutlined,
  EditOutlined,
  InboxOutlined,
  PlusOutlined,
  UploadOutlined
} from '@ant-design/icons'
import { ApiError, api } from '@/api'
import {
  deleteFormFile,
  ensureBucketName,
  fetchFormFileContent,
  uploadFormFile,
  type UploadOptions
} from '@/api/formFile'
import DataListLayout from '@/components/DataListLayout'
import { UploadConfirmDialog } from '@/components/UploadConfirmDialog'
import { useTableViewport } from '@/components/useTableViewport'
import { clearSession, readSession } from '@/session'
import styles from './ResourcePage.module.css'

const authzTypes = [
  { value: 0, label: 'EXPORT' },
  { value: 1, label: 'IMPORT' },
  { value: 2, label: 'IMPORT/EXPORT' }
]
const authzExps = [
  { value: 1, label: 'Single Time' },
  { value: 2, label: 'Multi Time' }
]
const imageExtensions = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'])

type Row = {
  id: number
  consigneeId: number
  consigneeName?: string | null
  custPortId: number
  custPortName?: string | null
  authzNo: string
  begDate: string
  endDate: string
  authzTypei: number
  authzTypes: string
  authzExpi: number
  authzExps: string
  formFileId?: number | null
  fileNameO?: string | null
  remark?: string | null
  isActived: boolean
}
type Option = { value: number; label: string }
type Preview = { url: string; kind: 'image' | 'pdf'; name: string }
type FormValues = {
  consigneeId?: number
  custPortId?: number
  authzNo?: string
  begDate?: string
  endDate?: string
  authzTypei?: number
  authzExpi?: number
  isActived?: boolean
  remark?: string
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function previewKind(name: string, contentType: string): Preview['kind'] | null {
  const type = contentType.split(';')[0].trim().toLowerCase()
  if (type.startsWith('image/')) return 'image'
  if (type === 'application/pdf') return 'pdf'
  const extension = name.split('.').pop()?.toLowerCase() ?? ''
  if (imageExtensions.has(extension)) return 'image'
  if (extension === 'pdf') return 'pdf'
  return null
}

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  URL.revokeObjectURL(url)
}

export function ConsigneeNoPage() {
  const navigate = useNavigate()
  const queryButtonRef = useRef<HTMLButtonElement>(null)
  const [draft, setDraft] = useState('')
  const {
    rows,
    total,
    page,
    pageSize,
    setPage,
    setPageSize,
    setKeyword,
    loading,
    error,
    refresh,
    syncPage,
    syncing
  } = usePagedList<Row>('/bzss/api/base/consignee-no')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [editing, setEditing] = useState<Row | null | undefined>(undefined)
  const [keepAdding, setKeepAdding] = useState(false)
  const [formSession, setFormSession] = useState(0)
  const [saving, setSaving] = useState(false)
  const [consignees, setConsignees] = useState<Option[]>([])
  const [ports, setPorts] = useState<Option[]>([])
  const [letter, setLetter] = useState<Row | null>(null)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [preview, setPreview] = useState<Preview | null>(null)
  const tableWidth = 1480
  const { viewportRef, scrollbarRef, scrollWidth, isOverflowing } = useTableViewport(
    tableWidth,
    rows
  )

  useEffect(() => {
    if (editing === undefined) return
    let cancelled = false
    Promise.all([
      loadAll<{ id: number; code: string; nameEn: string }>('/bzss/api/base/consignee'),
      loadAll<{ id: number; code: string; nameEn: string }>('/bzss/api/base/supp-cust-port')
    ])
      .then(([consigneeRows, portRows]) => {
        if (cancelled) return
        setConsignees(
          consigneeRows.map((item) => ({
            value: item.id,
            label: `${item.code} ${item.nameEn}`.trim()
          }))
        )
        setPorts(
          portRows.map((item) => ({ value: item.id, label: `${item.code} ${item.nameEn}`.trim() }))
        )
      })
      .catch((error: unknown) => {
        if (!cancelled) message.error(error instanceof Error ? error.message : '选项加载失败')
      })
    return () => {
      cancelled = true
    }
  }, [editing])

  async function remove(row: Row) {
    try {
      await api(`/bzss/api/base/consignee-no/${row.id}`, { method: 'DELETE' })
      message.success('删除成功')
      refresh()
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除失败')
    }
  }

  async function save(values: FormValues) {
    if (saving || editing === undefined) return
    const body = {
      consigneeId: values.consigneeId,
      custPortId: values.custPortId,
      authzNo: values.authzNo?.trim() ?? '',
      begDate: `${values.begDate}T00:00:00`,
      endDate: `${values.endDate}T00:00:00`,
      authzTypei: values.authzTypei,
      authzExpi: values.authzExpi,
      remark: values.remark?.trim() ? values.remark.trim() : null,
      isActived: Boolean(values.isActived)
    }
    setSaving(true)
    try {
      await api(
        editing ? `/bzss/api/base/consignee-no/${editing.id}` : '/bzss/api/base/consignee-no',
        {
          method: editing ? 'PUT' : 'POST',
          body: JSON.stringify(body)
        }
      )
      message.success('保存成功')
      setEditing(keepAdding ? null : undefined)
      if (keepAdding) setFormSession((n) => n + 1)
      // 服务端补全收件人、口岸及授权类型文本。
      syncPage()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        clearSession()
        navigate('/login', { replace: true })
        return
      }
      message.error(error instanceof Error ? error.message : '保存失败')
    } finally {
      setSaving(false)
    }
  }

  function closePreview() {
    setPreview((current) => {
      if (current) URL.revokeObjectURL(current.url)
      return null
    })
  }

  async function openLetter(row: Row) {
    const fileId = row.formFileId
    if (!fileId || fileId <= 0) return
    const hide = message.loading('正在打开文件', 0)
    try {
      const { blob, contentType } = await fetchFormFileContent(fileId)
      const name = row.fileNameO?.trim() || '授权函'
      const kind = previewKind(name, contentType)
      if (!kind) {
        downloadBlob(blob, name)
        return
      }
      const url = URL.createObjectURL(blob)
      setPreview((current) => {
        if (current) URL.revokeObjectURL(current.url)
        return { url, kind, name }
      })
    } catch (error) {
      message.error(error instanceof Error ? error.message : '无法打开文件')
    } finally {
      hide()
    }
  }

  async function uploadLetter(file: File, options: UploadOptions) {
    if (!letter || uploading) return
    const previousId = letter.formFileId && letter.formFileId > 0 ? letter.formFileId : 0
    setUploading(true)
    setProgress(0)
    try {
      const bucketName = await ensureBucketName()
      const uploaded = await uploadFormFile(
        file,
        {
          bucketName,
          appName: 'LinkWin',
          areaName: 'base',
          ownerKey: 'consignee',
          ownerId: letter.consigneeId
        },
        options,
        setProgress
      )
      await api(`/bzss/api/base/consignee-no/${letter.id}/file`, {
        method: 'PUT',
        body: JSON.stringify({
          formFileId: uploaded.id,
          fileNameO: uploaded.fileNameO || file.name,
          fileNameN: uploaded.fileNameN
        })
      })
      if (previousId > 0 && previousId !== uploaded.id) {
        try {
          await deleteFormFile(previousId, readSession()?.nickName || readSession()?.userName || '')
        } catch {
          message.warning('新文件已保存，旧文件未能删除')
        }
      }
      message.success('文件上传成功')
      setLetter(null)
      syncPage()
    } catch (error) {
      message.error(error instanceof Error ? error.message : '上传失败')
    } finally {
      setUploading(false)
      setProgress(0)
    }
  }

  async function removeLetter(row: Row) {
    const fileId = row.formFileId
    if (!fileId || fileId <= 0) return
    try {
      try {
        await deleteFormFile(fileId, readSession()?.nickName || readSession()?.userName || '')
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 404) throw error
      }
      await api(`/bzss/api/base/consignee-no/${row.id}/file`, {
        method: 'PUT',
        body: JSON.stringify({ formFileId: 0, fileNameO: '', fileNameN: '' })
      })
      message.success('文件已删除')
      syncPage()
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除失败')
    }
  }

  const columns = [
    { title: '授权码', dataIndex: 'authzNo', width: 140, ellipsis: true },
    { title: '提单收件人', dataIndex: 'consigneeName', width: 180, ellipsis: true },
    { title: '清关口岸', dataIndex: 'custPortName', width: 180, ellipsis: true },
    {
      title: '起始日期',
      dataIndex: 'begDate',
      width: 120,
      render: (value: string) => value?.slice(0, 10)
    },
    {
      title: '有效期至',
      dataIndex: 'endDate',
      width: 120,
      render: (value: string) => value?.slice(0, 10)
    },
    { title: '授权类型', dataIndex: 'authzTypes', width: 140 },
    { title: '有效次数', dataIndex: 'authzExps', width: 120 },
    {
      title: '启用',
      dataIndex: 'isActived',
      width: 80,
      render: (value: boolean) => (value ? '是' : '否')
    },
    { title: '备注', dataIndex: 'remark', width: 160, ellipsis: true },
    {
      title: '授权函',
      key: 'letter',
      width: 220,
      render: (_: unknown, row: Row) => {
        const stored = row.formFileId != null && row.formFileId > 0
        return (
          <div className={styles.fileRow} onClick={(event) => event.stopPropagation()}>
            {stored ? (
              <Popconfirm title="删除授权函？" onConfirm={() => removeLetter(row)}>
                <Tooltip title="删除文件">
                  <Button
                    type="link"
                    size="small"
                    danger
                    className={styles.fileAction}
                    icon={<DeleteOutlined />}
                    aria-label="删除授权函"
                  />
                </Tooltip>
              </Popconfirm>
            ) : (
              <Button
                type="link"
                size="small"
                className={styles.fileAction}
                icon={<UploadOutlined />}
                aria-label="上传授权函"
                onClick={() => setLetter(row)}
              />
            )}
            {stored ? (
              <Button
                type="link"
                size="small"
                className={styles.fileLink}
                title={row.fileNameO || '授权函'}
                onClick={() => void openLetter(row)}
              >
                {row.fileNameO}
              </Button>
            ) : (
              <Button
                type="link"
                size="small"
                className={styles.fileName}
                onClick={() => setLetter(row)}
              >
                上传
              </Button>
            )}
          </div>
        )
      }
    },
    {
      title: '操作',
      key: 'actions',
      width: 112,
      fixed: 'right' as const,
      align: 'center' as const,
      className: styles.actionColumn,
      render: (_: unknown, row: Row) => (
        <Space size={4}>
          <Tooltip title="编辑">
            <Button
              type="text"
              size="small"
              className={styles.editButton}
              icon={<EditOutlined />}
              aria-label="编辑"
              onClick={() => setEditing(row)}
            />
          </Tooltip>
          <Popconfirm title="确认删除？" onConfirm={() => remove(row)}>
            <Tooltip title="删除" placement="left">
              <Button
                type="text"
                size="small"
                className={styles.deleteButton}
                icon={<DeleteOutlined />}
                aria-label="删除"
                danger
              />
            </Tooltip>
          </Popconfirm>
        </Space>
      )
    }
  ]

  const initialValues: FormValues = editing
    ? {
        consigneeId: editing.consigneeId,
        custPortId: editing.custPortId,
        authzNo: editing.authzNo,
        begDate: editing.begDate?.slice(0, 10),
        endDate: editing.endDate?.slice(0, 10),
        authzTypei: editing.authzTypei,
        authzExpi: editing.authzExpi,
        isActived: editing.isActived,
        remark: editing.remark ?? ''
      }
    : {
        authzTypei: 1,
        authzExpi: 2,
        isActived: true,
        begDate: today(),
        endDate: today()
      }

  return (
    <section className={styles.page} aria-label="清关授权码管理">
      <DataListLayout
        loading={loading}
        interactionBlocked={loading || syncing}
        focusReturnRef={queryButtonRef}
        tableViewportRef={viewportRef}
        filters={
          <form
            className={styles.searchBar}
            onSubmit={(event) => {
              event.preventDefault()
              setPage(1)
              setKeyword(draft)
            }}
          >
            <Input
              className={styles.keywordInput}
              aria-label="关键字"
              allowClear
              placeholder="请输入关键字"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <div className={styles.searchActions}>
              <Button ref={queryButtonRef} type="primary" data-action="query" htmlType="submit">
                查询
              </Button>
              <Button
                onClick={() => {
                  setDraft('')
                  setPage(1)
                  setKeyword('')
                }}
              >
                重置
              </Button>
              <Button
                type="primary"
                data-action="create"
                icon={<PlusOutlined aria-hidden />}
                disabled={loading || syncing}
                onClick={() => setEditing(null)}
              >
                新增
              </Button>
            </div>
          </form>
        }
        table={
          <Table<Row>
            className={styles.resultTable}
            tableLayout="fixed"
            rowKey="id"
            size="middle"
            columns={columns}
            dataSource={rows}
            rowClassName={(row) => (row.id === selectedId ? (styles.selectedRow ?? '') : '')}
            onRow={(row) => ({
              onClick: () => setSelectedId(row.id),
              'aria-selected': row.id === selectedId
            })}
            pagination={false}
            scroll={{ x: tableWidth }}
            locale={{
              emptyText: (
                <Empty
                  image={<InboxOutlined className={styles.emptyImage} aria-hidden />}
                  description={
                    error ? (
                      <span role="alert">
                        {error} <Button onClick={refresh}>重新加载</Button>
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
            className={styles.horizontalScroll}
            data-overflow={isOverflowing ? 'true' : 'false'}
            role="region"
            aria-label="表格横向滚动"
            tabIndex={isOverflowing ? 0 : -1}
          >
            <div className={styles.horizontalScrollContent} style={{ width: scrollWidth }} />
          </div>
        }
        pagination={
          total > 0 ? (
            <Pagination
              size="small"
              current={page}
              pageSize={pageSize}
              total={total}
              showSizeChanger
              showQuickJumper
              disabled={loading || syncing}
              showTotal={(count, range) => `第 ${range[0]}–${range[1]} 条 / 总共 ${count} 条`}
              onChange={(nextPage, nextSize) => {
                setPageSize(nextSize)
                setPage(nextSize === pageSize ? nextPage : 1)
              }}
            />
          ) : null
        }
        loadingOverlay={
          loading ? (
            <div className={styles.loadingMask} role="status">
              <Spin size="large" />
              <span>正在加载中</span>
            </div>
          ) : null
        }
      />
      <Modal
        open={editing !== undefined}
        title={editing ? '编辑清关授权码' : '新增清关授权码'}
        confirmLoading={saving}
        afterClose={() => setKeepAdding(false)}
        footer={(buttons) => (
          <ContinueAdding checked={keepAdding} onChange={setKeepAdding} disabled={saving}>
            {buttons}
          </ContinueAdding>
        )}
        destroyOnHidden
        onCancel={() => {
          if (!saving) setEditing(undefined)
        }}
        okButtonProps={{ htmlType: 'submit', form: 'consignee-no-form' }}
      >
        <Form
          key={formSession}
          id="consignee-no-form"
          layout="horizontal"
          colon={false}
          labelAlign="start"
          labelCol={{ flex: '108px' }}
          wrapperCol={{ flex: 'auto' }}
          size="small"
          className={styles.editForm}
          initialValues={initialValues}
          onFinish={(values) => void save(values)}
        >
          <Form.Item
            name="consigneeId"
            label="提单收件人"
            rules={[{ required: true, message: '请选择提单收件人' }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              options={consignees}
              placeholder="请选择提单收件人"
            />
          </Form.Item>
          <Form.Item
            name="custPortId"
            label="清关口岸"
            rules={[{ required: true, message: '请选择清关口岸' }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              options={ports}
              placeholder="请选择清关口岸"
            />
          </Form.Item>
          <Form.Item
            name="authzNo"
            label="授权码"
            rules={[{ required: true, message: '请填写授权码' }]}
          >
            <Input maxLength={50} />
          </Form.Item>
          <Form.Item
            name="authzTypei"
            label="授权类型"
            rules={[{ required: true, message: '请选择授权类型' }]}
          >
            <Select options={authzTypes} />
          </Form.Item>
          <Form.Item
            name="begDate"
            label="起始日期"
            rules={[{ required: true, message: '请选择起始日期' }]}
          >
            <Input type="date" />
          </Form.Item>
          <Form.Item
            name="endDate"
            label="结束日期"
            rules={[{ required: true, message: '请选择结束日期' }]}
          >
            <Input type="date" />
          </Form.Item>
          <Form.Item
            name="authzExpi"
            label="有效次数"
            rules={[{ required: true, message: '请选择有效次数' }]}
          >
            <Select options={authzExps} />
          </Form.Item>
          <Form.Item name="isActived" label="启用" valuePropName="checked">
            <Switch />
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={3} maxLength={2000} />
          </Form.Item>
        </Form>
      </Modal>
      <UploadConfirmDialog
        open={letter != null}
        uploading={uploading}
        progress={progress}
        onCancel={() => {
          if (!uploading) setLetter(null)
        }}
        onConfirm={(file, options) => void uploadLetter(file, options)}
      />
      <Modal
        open={preview != null}
        title={preview?.name}
        footer={null}
        width={preview?.kind === 'pdf' ? 900 : 720}
        centered
        destroyOnHidden
        onCancel={closePreview}
      >
        {preview?.kind === 'image' ? (
          <img src={preview.url} alt={preview.name} className={styles.previewImage} />
        ) : preview?.kind === 'pdf' ? (
          <iframe title={preview.name} src={preview.url} className={styles.previewPdf} />
        ) : null}
      </Modal>
    </section>
  )
}
