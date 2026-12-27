import { seaText } from '@/i18n/seaText'
import { useEffect, useState } from 'react'
import { PaperClipOutlined } from '@ant-design/icons'
import { Alert, Modal, Spin } from 'antd'
import { fetchFormFileContent } from '@/api/File/FormFile'
import { downloadAttachment } from './downloadAttachment'
import { attachmentName, type Row } from './model'
import useSeaText from './useSeaText'
import css from './Editor.module.css'
import styles from './index.module.css'

export default function AttachmentLink({
  row,
  showAction = false
}: {
  row: Row
  showAction?: boolean
}) {
  const { tr } = useSeaText()
  const [preview, setPreview] = useState(false)
  const name = String(row.FileNameO || row.FileNameN || attachmentName(row)).trim()
  const canPreview = /\.(pdf|jpe?g|png|gif|webp|bmp|svg|avif|ico|apng)$/i.test(name)
  const action = canPreview
    ? tr('PreviewFile', '预览', 'Preview', 'معاينة')
    : tr('DownloadFile', '下载', 'Download', 'تنزيل')
  return (
    <>
      <button
        type="button"
        className={showAction ? styles.auditFile : css.previewLink}
        title={action}
        aria-haspopup={canPreview ? 'dialog' : undefined}
        onClick={() => {
          if (canPreview) setPreview(true)
          else void downloadAttachment(row)
        }}
      >
        {showAction && <PaperClipOutlined aria-hidden />}
        <bdi>{name}</bdi>
        {showAction && <span>{action}</span>}
      </button>
      {preview && (
        <AttachmentPreview
          id={Number(row.FormFileId)}
          name={name}
          close={() => setPreview(false)}
        />
      )}
    </>
  )
}

function AttachmentPreview({ id, name, close }: { id: number; name: string; close: () => void }) {
  return (
    <Modal
      open
      centered
      title={<bdi className={css.previewName}>{name}</bdi>}
      width={/\.pdf$/i.test(name) ? 960 : 800}
      onCancel={close}
      footer={null}
    >
      <AttachmentContent id={id} name={name} />
    </Modal>
  )
}

export function AttachmentContent({ id, name }: { id: number; name: string }) {
  const [url, setUrl] = useState('')
  const [error, setError] = useState('')
  const pdf = /\.pdf$/i.test(name)

  useEffect(() => {
    let active = true
    let objectUrl = ''
    async function load() {
      try {
        const { blob } = await fetchFormFileContent(id)
        if (pdf && !(await blob.slice(0, 1024).text()).includes('%PDF-'))
          throw new Error(seaText('PdfError'))
        if (!active) return
        // 文件服务可能返回通用二进制类型，仅允许 PDF 在内嵌窗口中打开。
        objectUrl = URL.createObjectURL(pdf ? blob.slice(0, blob.size, 'application/pdf') : blob)
        setUrl(objectUrl)
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : seaText('ReadAttachment'))
      }
    }
    // 跳过已卸载的预览，避免开发模式重复挂载时下载两次。
    queueMicrotask(() => {
      if (active) void load()
    })
    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [id, pdf])

  return (
    <>
      {error ? (
        <Alert type="error" title={error} />
      ) : !url ? (
        <Spin className={css.previewLoading} />
      ) : pdf ? (
        <iframe title={name} src={url} className={css.previewPdf} />
      ) : (
        <img
          className={css.previewImage}
          src={url}
          alt={name}
          onError={() => setError(seaText('ImageError'))}
        />
      )}
    </>
  )
}
