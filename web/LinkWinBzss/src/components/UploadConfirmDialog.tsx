import useLanguage from '@shared/i18n/useLanguage'
import useFilePicker from '@shared/useFilePicker'
import { useState } from 'react'
import { Button, InputNumber, Modal, Progress, Radio, Space } from 'antd'
import { FileOutlined } from '@ant-design/icons'
import type { UploadOptions } from '@/types/File/FormFile'

import { attachmentFormats } from './useUploadSelection'
import styles from './UploadConfirmDialog.module.css'

const sizeThreshold = 2 * 1024 * 1024

type Props = {
  title?: string
  initialFile: File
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
  initialFile,
  uploading,
  progress,
  onConfirm,
  onCancel
}: Props) {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  const [file, setFile] = useState(initialFile)
  const [useChunked, setUseChunked] = useState(initialFile.size > sizeThreshold)
  const [chunkSizeKb, setChunkSizeKb] = useState(512)
  const [dragging, setDragging] = useState(false)

  const { pick, inputProps } = useFilePicker(take, attachmentFormats)

  function take(next: File) {
    if (uploading) return
    setFile(next)
    setUseChunked(next.size > sizeThreshold)
    setChunkSizeKb(512)
  }

  return (
    <Modal
      centered
      title={title ?? text('Consignee.UploadTitle')}
      open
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
            onClick={() => onConfirm(file, { useChunked, chunkSizeKb })}
          >
            {text('Consignee.StartUpload')}
          </Button>
        </Space>
      }
    >
      <input {...inputProps} disabled={uploading} />
      <button
        type="button"
        disabled={uploading}
        onClick={() => pick()}
        className={dragging ? `${styles.file} ${styles.dropActive}` : styles.file}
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
        <FileOutlined className={styles.fileIcon} />
        <span className={styles.fileInfo}>
          <span dir="auto" className={styles.fileName} title={file.name}>
            {file.name}
          </span>
          <span className={styles.meta}>
            {text('Consignee.Size')} <bdi>{formatSize(file.size)}</bdi> ·{' '}
            {file.name.split('.').pop()?.toUpperCase() || text('Consignee.File')}
          </span>
          {!uploading && <span className={styles.choose}>{text('Consignee.ChooseFile')}</span>}
        </span>
      </button>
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
      {uploading && <Progress percent={progress} />}
    </Modal>
  )
}
