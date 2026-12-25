import useFileError from '@/i18n/useFileError'
import { useState } from 'react'
import { Button, Modal, Popconfirm, message } from 'antd'
import { DeleteOutlined, UploadOutlined } from '@ant-design/icons'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import useLanguage from '@shared/i18n/useLanguage'
import { api, ApiError } from '@/api'
import { readSession } from '@/session'
import { UploadConfirmDialog } from '@/components/UploadConfirmDialog'
import type { Row } from './types'
import styles from './index.module.css'
import {
  deleteFormFile,
  ensureBucketName,
  fetchFormFileContent,
  uploadFormFile,
  type UploadOptions
} from '@/api/formFile'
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

export function useLetter(syncPage: () => void) {
  const canEdit = useFunctionAccess()('edit')
  const {
    ui,
    reference: { text }
  } = useLanguage()
  const fileError = useFileError()
  const [letter, setLetter] = useState<Row | null>(null)
  const [uploading, setUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [preview, setPreview] = useState<Preview | null>(null)
  function closePreview() {
    setPreview((current) => {
      if (current) URL.revokeObjectURL(current.url)
      return null
    })
  }

  async function openLetter(row: Row) {
    const fileId = row.formFileId
    if (!fileId || fileId <= 0) return
    const hide = message.loading(text('Consignee.Opening'), 0)
    try {
      const { blob, contentType } = await fetchFormFileContent(fileId)
      const name = row.fileNameO?.trim() || text('ConsigneeNo.Letter')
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
          message.warning(text('Consignee.CleanupFailed'))
        }
      }
      message.success(ui(previousId > 0 ? 'Message.FileUpdated' : 'Message.Uploaded'))
      setLetter(null)
      syncPage()
    } catch (error) {
      message.error(fileError(error, ui('Message.UploadFailed')))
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
      message.success(ui('Message.FileDeleted'))
      syncPage()
    } catch (error) {
      message.error(fileError(error, ui('Message.DeleteFailed')))
    }
  }

  function renderLetter(row: Row) {
    const stored = row.formFileId != null && row.formFileId > 0
    return (
      <div className={styles.fileRow} onClick={(event) => event.stopPropagation()}>
        {stored && canEdit && (
          <Popconfirm
            title={text('ConsigneeNo.ConfirmDeleteLetter')}
            onConfirm={() => void removeLetter(row)}
            okText={ui('Button.Confirm')}
            cancelText={ui('Button.Cancel')}
          >
            <Button
              type="link"
              size="small"
              danger
              className={styles.fileAction}
              icon={<DeleteOutlined />}
              title={text('ConsigneeNo.DeleteLetter')}
              aria-label={text('ConsigneeNo.DeleteLetter')}
            />
          </Popconfirm>
        )}
        {canEdit && (
          <Button
            type="link"
            size="small"
            className={styles.fileAction}
            icon={<UploadOutlined />}
            title={text(stored ? 'ConsigneeNo.ReplaceLetter' : 'ConsigneeNo.UploadLetter')}
            aria-label={text(stored ? 'ConsigneeNo.ReplaceLetter' : 'ConsigneeNo.UploadLetter')}
            onClick={() => setLetter(row)}
          />
        )}
        {stored ? (
          <Button
            type="link"
            size="small"
            className={styles.fileLink}
            aria-label={text('ConsigneeNo.OpenLetter') + ' ' + (row.fileNameO ?? '')}
            title={row.fileNameO || text('ConsigneeNo.Letter')}
            onClick={() => void openLetter(row)}
          >
            <bdi>{row.fileNameO || text('ConsigneeNo.Letter')}</bdi>
          </Button>
        ) : (
          canEdit && (
            <Button
              type="link"
              size="small"
              className={styles.fileName}
              onClick={() => setLetter(row)}
            >
              {ui('Button.Upload')}
            </Button>
          )
        )}
      </div>
    )
  }

  const dialogs = (
    <>
      <UploadConfirmDialog
        title={text(
          (letter?.formFileId ?? 0) > 0 ? 'ConsigneeNo.ReplaceLetter' : 'ConsigneeNo.UploadLetter'
        )}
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
  return { renderLetter, dialogs }
}
