import useLanguage from '@shared/i18n/useLanguage'
import SearchBar from '@shared/components/SearchBar'
import { useFileList } from '@/hooks/useFileList'
import DataList from '@shared/components/DataList'
import EditorDrawer from '@shared/components/EditorDrawer'
import useMediaQuery from '@shared/components/useMediaQuery'

import cardStyles from '../Crud/RecordCard.module.css'
import { useDesktopColumns } from './DesktopTable'
import MobileCards from './MobileCards'
import { useEffect, useRef, useState } from 'react'
import { Button, Form, Input, InputNumber, Modal, Progress, Select, Tooltip, message } from 'antd'
import { CopyOutlined, DeleteOutlined, DownloadOutlined, UploadOutlined } from '@ant-design/icons'
import { usePageTitle } from '@/branding'
import { captureRequestSession } from '@/auth/session'
import {
  abortUpload,
  completeUpload,
  deleteFile,
  downloadFile,
  initiateUpload,
  listBuckets,
  pageFiles,
  uploadChunk,
  uploadFile
} from '@/api/file'
import type { Bucket, FileRow, UploadMeta } from '@/types/file'
import styles from './index.module.css'

const DIRECT_LIMIT = 8 * 1024 * 1024
const CHUNK_SIZE = 2 * 1024 * 1024

function loadPage(request: {
  page: number
  size: number
  keyword: string
  bucketId?: number | undefined
}) {
  return pageFiles(request.page, request.size, request.keyword, request.bucketId)
}

export default function FilesPage() {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  const [modal, holder] = Modal.useModal()

  const fileInput = useRef<HTMLInputElement>(null)
  function fieldRules(label: string, max: number) {
    return [
      { required: true, message: ui('Form.Enter', { name: label }) },
      { max, message: text('File.MaxChars', { label, max }) }
    ]
  }

  usePageTitle(text('File.Title'))
  const [buckets, setBuckets] = useState<Bucket[]>([])
  const { list, filters, refresh, bucketId, filterBucket } = useFileList(loadPage, '/file/files')
  const columns = useDesktopColumns()
  const mobile = useMediaQuery('(max-width: 767px)')

  const [open, setOpen] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [percent, setPercent] = useState(0)
  const [file, setFile] = useState<File | null>(null)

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

  async function submit(values: UploadMeta) {
    if (!file) {
      message.warning(text('File.Choose'))
      return
    }
    setUploading(true)
    setPercent(0)
    try {
      if (file.size > DIRECT_LIMIT) await uploadChunked(values, file)
      else await uploadDirect(values, file)
      message.success(text('File.Uploaded'))
      setOpen(false)
      setFile(null)
      refresh()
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
    modal.confirm({
      cancelText: ui('Button.Cancel'),
      title: text('File.Delete'),
      content: text('File.DeleteConfirm', { name: row.fileNameO ?? row.id }),
      okText: ui('Button.Delete'),
      okButtonProps: { danger: true },
      onOk: async () => {
        await deleteFile(row.id, deleterNic)
        message.success(ui('Message.DeletedShort'))
        refresh()
      }
    })
  }

  async function copyAddress(row: FileRow) {
    if (!row.fileUrl) return
    try {
      await navigator.clipboard.writeText(row.fileUrl)
      message.success(text('File.Copied'))
    } catch {
      message.error(text('File.CopyFailed'))
    }
  }

  async function download(row: FileRow) {
    try {
      const blob = await downloadFile(row.id, text('File.DownloadFailed'))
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

  return (
    <section className={cardStyles.page} aria-label={text('File.Manage')}>
      {holder}
      <DataList<FileRow>
        {...list}
        stickyHeader
        columns={columns}
        filters={
          <div className={styles.filters}>
            <SearchBar
              {...filters}
              compact={mobile}
              placeholder={mobile ? ui('Button.Search') : text('File.Search')}
              actions={
                <Button
                  type="primary"
                  data-action="create"
                  icon={<UploadOutlined aria-hidden />}
                  onClick={() => {
                    setPercent(0)
                    setFile(null)
                    setOpen(true)
                  }}
                >
                  {text('File.UploadFile')}
                </Button>
              }
            >
              <Select<number | undefined>
                className={styles.bucketFilter ?? ''}
                aria-label={text('File.Filter')}
                allowClear
                placeholder={ui('Form.AllBuckets')}
                value={bucketId}
                options={buckets.map((b) => ({ value: b.id, label: b.bucketName ?? String(b.id) }))}
                onChange={filterBucket}
                popupMatchSelectWidth={180}
              />
            </SearchBar>
          </div>
        }
        actionWidth={132}
        actions={(row, showLabels) => (
          <>
            <Tooltip title={ui('Button.Download')}>
              <Button
                type="text"
                size="small"
                icon={<DownloadOutlined />}
                aria-label={ui('Button.Download')}
                onClick={() => void download(row)}
              >
                {showLabels ? ui('Button.Download') : null}
              </Button>
            </Tooltip>
            <Tooltip title={row.fileUrl ? text('File.Copy') : text('File.NoLink')}>
              <span>
                <Button
                  type="text"
                  size="small"
                  icon={<CopyOutlined />}
                  aria-label={text('File.Copy')}
                  disabled={!row.fileUrl}
                  onClick={() => void copyAddress(row)}
                >
                  {showLabels ? text('File.Copy') : null}
                </Button>
              </span>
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
        cardLabel={(row) => row.fileNameO || String(row.id)}
        cardClassName={[cardStyles.card, styles.card].join(' ')}
        cardContent={(row, actions) => (
          <MobileCards row={row} actions={actions} columns={columns} />
        )}
      />
      {open && (
        <EditorDrawer
          mobileDrawer
          title={text('File.UploadFile')}
          onCancel={() => setOpen(false)}
          saving={uploading}
          formId="files-editor"
          submit={
            <Button type="primary" htmlType="submit" form="files-editor" loading={uploading}>
              {text('File.Upload')}
            </Button>
          }
        >
          <Form<UploadMeta>
            id="files-editor"
            disabled={uploading}
            onFinish={(values) => void submit(values)}
            layout="vertical"
            initialValues={{
              bucketName: buckets.find((b) => b.id === bucketId)?.bucketName,
              appName: 'LinkWin',
              areaName: 'default',
              ownerKey: 'file',
              ownerId: 1
            }}
          >
            <Form.Item
              name="bucketName"
              label={text('Bucket.Title')}
              rules={[{ required: true, message: text('Bucket.Select') }]}
            >
              <Select
                options={buckets.map((item) => ({
                  value: item.bucketName,
                  label: item.bucketName
                }))}
              />
            </Form.Item>
            <Form.Item
              name="appName"
              label={ui('Form.App')}
              rules={fieldRules(ui('Form.App'), 100)}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="areaName"
              label={text('File.Area')}
              rules={fieldRules(text('File.Area'), 50)}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="ownerKey"
              label={text('File.OwnerKey')}
              rules={fieldRules(text('File.OwnerKey'), 100)}
            >
              <Input />
            </Form.Item>
            <Form.Item
              name="ownerId"
              label={text('File.OwnerId')}
              rules={[{ required: true, type: 'number', min: 1, message: text('File.ValidOwner') }]}
            >
              <InputNumber style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item label={text('File.Item')} required>
              <div className={styles.fileInput}>
                <Button disabled={uploading} onClick={() => fileInput.current?.click()}>
                  {text('File.Choose')}
                </Button>
                <bdi aria-live="polite">{file?.name}</bdi>
              </div>
              <input
                hidden
                ref={fileInput}
                aria-label={text('File.Item')}
                type="file"
                disabled={uploading}
                onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              />
            </Form.Item>
            {uploading && <Progress percent={percent} />}
          </Form>
        </EditorDrawer>
      )}
    </section>
  )
}
