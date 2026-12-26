import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useState } from 'react'
import { Button, InputNumber, Modal, Progress, Radio, Space } from 'antd'
import { FileOutlined, InboxOutlined } from '@ant-design/icons'
import type { UploadOptions } from '@/api/formFile'
import styles from './UploadConfirmDialog.module.css'

const sizeThreshold = 2 * 1024 * 1024

type Props = {
  title?: string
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

export function UploadConfirmDialog({
  title,
  open,
  uploading,
  progress,
  onConfirm,
  onCancel
}: Props) {
  const {
    ui,
    reference: { text }
  } = useLanguage()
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
      centered
      title={title ?? text('Consignee.UploadTitle')}
      open={open}
      width={460}
      mask={{ closable: !uploading }}
      closable={!uploading}
      onCancel={() => {
        if (!uploading) onCancel()
      }}
      footer={
        <Space>
          <Button disabled={uploading} onClick={onCancel}>
            {ui('Button.Cancel')}
          </Button>
          <Button
            type="primary"
            loading={uploading}
            disabled={!file}
            onClick={() => file && onConfirm(file, { useChunked, chunkSizeKb })}
          >
            {text('Consignee.StartUpload')}
          </Button>
        </Space>
      }
    >
      {file ? (
        <div className={styles.file}>
          <FileOutlined className={styles.fileIcon} />
          <div>
            <div dir="auto" className={styles.fileName} title={file.name}>
              {file.name}
            </div>
            <div className={styles.meta}>
              {text('Consignee.Size')} <bdi>{formatSize(file.size)}</bdi> ·{' '}
              {file.name.split('.').pop()?.toUpperCase() || text('Consignee.File')}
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
          <span>{text('Consignee.ChooseFile')}</span>
          <span className={styles.meta}>
            {text('Consignee.Formats')}{' '}
            <bdi dir="ltr">
              .pdf、.doc、.docx、.xls、.xlsx、.jpg、.jpeg、.png、.gif、.webp、.bmp
            </bdi>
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
            <Radio value="normal">{text('Consignee.Normal')}</Radio>
            <Radio value="chunked">{text('Consignee.Chunked')}</Radio>
          </Radio.Group>
          {useChunked && (
            <div className={styles.chunk}>
              <span>{text('Consignee.ChunkSize')}</span>
              <InputNumber
                min={64}
                max={8192}
                step={64}
                value={chunkSizeKb}
                disabled={uploading}
                onChange={(value) => setChunkSizeKb(Number(value) || 512)}
              />
              <span className={styles.meta}>
                {text('Consignee.ChunkCount', {
                  count: Math.ceil(file.size / (chunkSizeKb * 1024))
                })}
              </span>
            </div>
          )}
        </div>
      )}
      {uploading && <Progress percent={progress} />}
    </Modal>
  )
}
