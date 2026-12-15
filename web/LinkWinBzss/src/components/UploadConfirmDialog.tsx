import { useEffect, useState } from 'react'
import { Button, InputNumber, Modal, Progress, Radio, Space } from 'antd'
import { FileOutlined, InboxOutlined } from '@ant-design/icons'
import type { UploadOptions } from '@/api/formFile'
import styles from './UploadConfirmDialog.module.css'

const sizeThreshold = 2 * 1024 * 1024

type Props = {
  open: boolean
  uploading: boolean
  progress: number
  onConfirm: (file: File, options: UploadOptions) => void
  onCancel: () => void
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB']
  let size = bytes / 1024
  let unit = 0
  while (size >= 1024 && unit < units.length - 1) {
    size /= 1024
    unit += 1
  }
  return `${size.toFixed(size >= 10 ? 0 : 1)} ${units[unit]}`
}

export function UploadConfirmDialog({ open, uploading, progress, onConfirm, onCancel }: Props) {
  const [file, setFile] = useState<File | null>(null)
  const [useChunked, setUseChunked] = useState(false)
  const [chunkSizeKb, setChunkSizeKb] = useState(512)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    if (!open) return
    setFile(null)
    setUseChunked(false)
    setChunkSizeKb(512)
    setDragging(false)
  }, [open])

  function take(next: File) {
    setFile(next)
    setUseChunked(next.size > sizeThreshold)
  }

  return (
    <Modal
      title="文件上传确认"
      open={open}
      width={460}
      maskClosable={!uploading}
      closable={!uploading}
      onCancel={() => {
        if (!uploading) onCancel()
      }}
      footer={
        <Space>
          <Button disabled={uploading} onClick={onCancel}>
            取消
          </Button>
          <Button
            type="primary"
            loading={uploading}
            disabled={!file}
            onClick={() => file && onConfirm(file, { useChunked, chunkSizeKb })}
          >
            开始上传
          </Button>
        </Space>
      }
    >
      {file ? (
        <div className={styles.file}>
          <FileOutlined className={styles.fileIcon} />
          <div>
            <div className={styles.fileName} title={file.name}>
              {file.name}
            </div>
            <div className={styles.meta}>
              大小 {formatSize(file.size)} · {file.name.split('.').pop()?.toUpperCase() || '文件'}
            </div>
          </div>
        </div>
      ) : (
        <label
          className={dragging ? `${styles.drop} ${styles.dropActive}` : styles.drop}
          onDragEnter={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragOver={(event) => event.preventDefault()}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault()
            setDragging(false)
            const dropped = event.dataTransfer.files[0]
            if (dropped) take(dropped)
          }}
        >
          <InboxOutlined className={styles.dropIcon} />
          <span>拖拽文件到此处或点击选择文件</span>
          <span className={styles.meta}>
            支持 .pdf、.doc、.docx、.xls、.xlsx、.jpg、.jpeg、.png、.gif、.webp、.bmp
          </span>
          <input
            className={styles.input}
            type="file"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.webp,.bmp,image/*"
            onChange={(event) => {
              const selected = event.target.files?.[0]
              if (selected) take(selected)
              event.target.value = ''
            }}
          />
        </label>
      )}
      {file && (
        <div className={styles.options}>
          <Radio.Group
            value={useChunked ? 'chunked' : 'normal'}
            disabled={uploading}
            onChange={(event) => setUseChunked(event.target.value === 'chunked')}
          >
            <Radio value="normal">普通上传（适合 2MB 以内）</Radio>
            <Radio value="chunked">分片上传（适合较大文件）</Radio>
          </Radio.Group>
          {useChunked && (
            <div className={styles.chunk}>
              <span>分片大小 (KB)</span>
              <InputNumber
                min={64}
                max={8192}
                step={64}
                value={chunkSizeKb}
                disabled={uploading}
                onChange={(value) => setChunkSizeKb(Number(value) || 512)}
              />
              <span className={styles.meta}>
                约 {Math.ceil(file.size / (chunkSizeKb * 1024))} 片
              </span>
            </div>
          )}
        </div>
      )}
      {uploading && <Progress percent={progress} />}
    </Modal>
  )
}
