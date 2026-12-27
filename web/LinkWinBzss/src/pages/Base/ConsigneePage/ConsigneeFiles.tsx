import { bindConsigneeFile } from '@/api/Base/Consignee'
import useFileError from '@/i18n/useFileError'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import useLanguage from '@shared/i18n/useLanguage'
import { useState } from 'react'
import { Button, Modal, Popconfirm, Tooltip, message } from 'antd'
import { DeleteOutlined, UploadOutlined } from '@ant-design/icons'
import { ApiError } from '@/api'
import type { UploadOptions } from '@/types/File/FormFile'
import {
  consigneeFileTarget,
  deleteFormFile,
  fetchFormFileContent,
  uploadFormFile
} from '@/api/File/FormFile'
import { UploadConfirmDialog } from '@/components/UploadConfirmDialog'
import useUploadSelection from '@/components/useUploadSelection'
import { readSession } from '@/session'
import styles from '@/components/Resource/ResourcePage.module.css'

const fileKinds = ['ConsigneeCR', 'VATCertificate', 'NationalAddress', 'ConsigneeLOA'] as const
const rank = (code?: string | null) => fileKinds.findIndex((item) => item === code)
const imageExtensions = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'svg'])

type Preview = { url: string; kind: 'image' | 'pdf'; name: string }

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

type ConsigneeFile = {
  id: number
  attnType?: string | null
  formFileId?: number | null
  fileNameO?: string | null
}

export function ConsigneeFiles({
  consigneeId,
  files,
  onChanged
}: {
  consigneeId: number
  files: ConsigneeFile[]
  onChanged: () => void
}) {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  const canEdit = useFunctionAccess()('edit')
  const fileError = useFileError()
  function fileLabel(code?: string | null) {
    const key = fileKinds.find((item) => item === code)
    return key ? text(`Consignee.${key}`) : code || text('Consignee.File')
  }
  const { pick, inputProps, selection, clear } = useUploadSelection<ConsigneeFile>()
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [preview, setPreview] = useState<Preview | null>(null)
  const ordered = [...files].sort((a, b) => {
    const left = rank(a.attnType)
    const right = rank(b.attnType)
    return (left < 0 ? fileKinds.length : left) - (right < 0 ? fileKinds.length : right)
  })

  async function confirm(file: File, options: UploadOptions) {
    if (!selection || uploading) return
    const { target } = selection
    const previousId = target.formFileId && target.formFileId > 0 ? target.formFileId : 0
    setUploading(true)
    setProgress(0)
    try {
      const uploaded = await uploadFormFile(
        file,
        await consigneeFileTarget(consigneeId),
        options,
        setProgress
      )
      await bindConsigneeFile(target.id, {
        formFileId: uploaded.id,
        fileNameO: uploaded.fileNameO || file.name,
        fileNameN: uploaded.fileNameN
      })
      if (previousId > 0 && previousId !== uploaded.id) {
        try {
          await deleteFormFile(previousId, readSession()?.nickName || readSession()?.userName || '')
        } catch {
          message.warning(text('Consignee.CleanupFailed'))
        }
      }
      message.success(previousId > 0 ? ui('Message.FileUpdated') : ui('Message.Uploaded'))
      clear()
      onChanged()
    } catch (error) {
      message.error(fileError(error, ui('Message.UploadFailed')))
    } finally {
      setUploading(false)
      setProgress(0)
    }
  }

  async function remove(file: ConsigneeFile) {
    const fileId = file.formFileId
    if (!fileId || fileId <= 0) return
    try {
      try {
        await deleteFormFile(fileId, readSession()?.nickName || readSession()?.userName || '')
      } catch (error) {
        if (!(error instanceof ApiError) || error.status !== 404) throw error
      }
      await bindConsigneeFile(file.id, { formFileId: 0, fileNameO: '', fileNameN: '' })
      message.success(ui('Message.FileDeleted'))
      onChanged()
    } catch (error) {
      message.error(fileError(error, ui('Message.DeleteFailed')))
    }
  }

  function closePreview() {
    setPreview((current) => {
      if (current) URL.revokeObjectURL(current.url)
      return null
    })
  }

  async function openFile(file: ConsigneeFile) {
    const fileId = file.formFileId
    if (!fileId || fileId <= 0) return
    const hide = message.loading(text('Consignee.Opening'), 0)
    try {
      const { blob, contentType } = await fetchFormFileContent(fileId)
      const name = file.fileNameO?.trim() || file.attnType || text('Consignee.File')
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
      message.error(fileError(error, text('Consignee.OpenFailed')))
    } finally {
      hide()
    }
  }

  if (ordered.length === 0) return <span>—</span>

  return (
    <>
      <div className={styles.fileList} onClick={(event) => event.stopPropagation()}>
        <input {...inputProps} />
        {ordered.map((file) => {
          const name = fileLabel(file.attnType)
          const upload = text('Consignee.UploadFile', { name })
          const replace = text('Consignee.ReplaceFile', { name })
          const removeLabel = text('Consignee.DeleteFile', { name })
          const stored = file.formFileId != null && file.formFileId > 0
          return (
            <div key={file.id} className={styles.fileRow}>
              {canEdit && stored && (
                <Tooltip title={replace}>
                  <Button
                    type="link"
                    size="small"
                    className={styles.fileAction}
                    icon={<UploadOutlined />}
                    aria-label={replace}
                    onClick={() => pick(file)}
                  />
                </Tooltip>
              )}
              {canEdit &&
                (stored ? (
                  <Popconfirm
                    title={text('Consignee.ConfirmDeleteFile', { name })}
                    onConfirm={() => void remove(file)}
                  >
                    <Button
                      title={removeLabel}
                      type="link"
                      size="small"
                      danger
                      className={styles.fileAction}
                      icon={<DeleteOutlined />}
                      aria-label={removeLabel}
                    />
                  </Popconfirm>
                ) : (
                  <Button
                    type="link"
                    size="small"
                    className={styles.fileAction}
                    icon={<UploadOutlined />}
                    aria-label={upload}
                    onClick={() => pick(file)}
                  />
                ))}
              <Button
                disabled={!stored && !canEdit}
                type="link"
                size="small"
                className={stored ? styles.fileLink : styles.fileName}
                title={stored ? file.fileNameO || name : upload}
                aria-label={stored ? text('Consignee.OpenFile', { name }) : upload}
                onClick={() => (stored ? void openFile(file) : pick(file))}
              >
                {name}
              </Button>
            </div>
          )
        })}
      </div>
      {selection && (
        <UploadConfirmDialog
          title={text(
            (selection.target.formFileId ?? 0) > 0
              ? 'Consignee.ReplaceFile'
              : 'Consignee.UploadFile',
            { name: fileLabel(selection.target.attnType) }
          )}
          initialFile={selection.file}
          uploading={uploading}
          progress={progress}
          onCancel={clear}
          onConfirm={(file, options) => void confirm(file, options)}
        />
      )}
      <Modal
        open={preview != null}
        title={<bdi>{preview?.name}</bdi>}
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
    </>
  )
}

export function readConsigneeFiles(value: unknown): ConsigneeFile[] {
  if (!Array.isArray(value)) return []
  return value.filter(
    (item: unknown): item is ConsigneeFile =>
      !!item &&
      typeof item === 'object' &&
      'id' in item &&
      typeof item.id === 'number' &&
      (!('attnType' in item) || item.attnType == null || typeof item.attnType === 'string') &&
      (!('fileNameO' in item) || item.fileNameO == null || typeof item.fileNameO === 'string') &&
      (!('formFileId' in item) || item.formFileId == null || typeof item.formFileId === 'number')
  )
}
