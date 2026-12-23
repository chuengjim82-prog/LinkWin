import { useEffect, useState, type ReactNode } from 'react'
import { Alert, Button, Empty, Modal, Popconfirm, Space, Spin, Tag, message } from 'antd'
import {
  deleteFormFile,
  ensureBucketName,
  fetchFormFileContent,
  uploadFormFile,
  type UploadOptions
} from '@/api/formFile'
import { UploadConfirmDialog } from '@/components/UploadConfirmDialog'
import { api } from '@/api'
import { readSession } from '@/session'
import { isNeedful, needsAudit, newRequestId, post, root, type Detail, type Row } from './model'
import { downloadAttachment } from './downloadAttachment'
import css from './Editor.module.css'

function AttachmentPreview({ id, name, close }: { id: number; name: string; close: () => void }) {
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
          throw new Error('无法识别 PDF 文件，请检查附件内容')
        if (!active) return
        // 文件服务可能返回通用二进制类型，仅允许 PDF 在内嵌窗口中打开。
        objectUrl = URL.createObjectURL(pdf ? blob.slice(0, blob.size, 'application/pdf') : blob)
        setUrl(objectUrl)
      } catch (e) {
        if (active) setError(e instanceof Error ? e.message : '附件读取失败，请重试')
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
    <Modal
      open
      centered
      title={<bdi className={css.previewName}>{name}</bdi>}
      width={pdf ? 960 : 800}
      onCancel={close}
      footer={null}
    >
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
          onError={() => setError('图片加载失败，请检查文件格式或重新上传')}
        />
      )}
    </Modal>
  )
}

async function removeUploadedFile(order: Detail, row: Row) {
  // 删除文件前核对最新关联，避免旧编辑页误删已替换或已被引用的文件。
  const latest = await api<Detail>(root + '/' + order.header.Id, { cache: 'no-store' })
  const current = latest.files.find((item) => item.Id === row.Id)
  if (
    latest.header.RowVer !== order.header.RowVer ||
    !current?.IsUpload ||
    current.IsQuoted ||
    !current.NeAudit ||
    current.ContainerId != null ||
    current.FormFileId !== row.FormFileId
  )
    throw new Error('订单附件已变更，请重新打开订单后再操作')
  if (latest.files.some((item) => item.Id !== row.Id && item.FormFileId === row.FormFileId))
    throw new Error('该文件仍被其他附件引用，无法删除')
  const session = readSession()
  await deleteFormFile(Number(current.FormFileId), session?.nickName || session?.userName || '')
}

type Props = {
  order: Detail
  busy: boolean
  onBusy: (busy: boolean) => void
} & (
  | {
      mode?: 'edit'
      productChanged: boolean
      onSaved: (file: Row, rowVer: string) => void
    }
  | {
      mode: 'detail'
      editable: boolean
      onRefresh: () => Promise<void>
      onAudit?: (row: Row) => void
      renderInfo: (row: Row) => ReactNode
    }
)

export default function OrderAttachments(props: Props) {
  const { order, busy, onBusy } = props
  const productChanged = props.mode !== 'detail' && props.productChanged
  const supplement = props.mode === 'detail' && !props.editable
  const readOnly = [8, 9, 99].includes(Number(order.header.Statusi))
  const replaceLabel = supplement ? '补传' : '重新上传'
  const [selected, setSelected] = useState<Row>()
  const [preview, setPreview] = useState<{ id: number; name: string }>()
  const [progress, setProgress] = useState(0)
  const [staged, setStaged] = useState<{ file: File; id: number }>()
  const [pending, setPending] = useState<{ id: number; removing: boolean }>()
  const rows = order.files.filter(needsAudit)
  const uploaded = (row: Row) => !!row.IsUpload && Number(row.FormFileId) > 0

  function closeUpload() {
    setSelected(undefined)
    setStaged(undefined)
    setProgress(0)
  }

  async function save(row: Row, upload?: { file: File; options: UploadOptions }) {
    const file = upload?.file
    if (busy || productChanged || pending || readOnly || (supplement && !upload)) return
    if (file?.size === 0) return message.warning('请选择非空文件')
    const orderId = Number(order.header.Id)
    const attachmentId = Number(row.Id)
    setPending({ id: attachmentId, removing: !file })
    onBusy(true)
    let fileDeleted = false
    try {
      if (!upload) {
        await removeUploadedFile(order, row)
        fileDeleted = true
      }
      // 文件已传到文件服务时，重试只需再次绑定订单。
      let formFileId = file && staged?.file === file ? staged.id : null
      if (upload && file && !formFileId) {
        setProgress(0)
        const result = await uploadFormFile(
          file,
          {
            bucketName: await ensureBucketName(),
            appName: 'LinkWin',
            areaName: 'bzss',
            ownerKey: 'sea-order',
            ownerId: orderId
          },
          upload.options,
          setProgress
        )
        if (!(result.id > 0)) throw new Error('文件服务未返回有效的文件编号')
        formFileId = result.id
        setStaged({ file, id: result.id })
      }
      const request = { requestId: newRequestId(), orderId, rowVer: order.header.RowVer }
      if (supplement) {
        // 非编辑阶段沿用补传命令，保留之前的文件和审核结果。
        await post<number>('command', {
          ...request,
          action: 'file',
          values: { AttachmentId: attachmentId, FormFileId: formFileId }
        })
      } else {
        const result = await post<{ file: Row; rowVer: string }>('attachment', {
          ...request,
          attachmentId,
          formFileId
        })
        if (props.mode !== 'detail') props.onSaved(result.file, result.rowVer)
      }
      closeUpload()
      if (props.mode === 'detail') await props.onRefresh()
      message.success(file ? '订单附件已上传' : '附件已删除，可重新上传')
    } catch (error) {
      if (fileDeleted) message.error('文件已删除，订单附件状态未确认，请重新打开订单核对并重试')
      else message.error(error instanceof Error ? error.message : '操作失败，请重试')
    } finally {
      setPending(undefined)
      onBusy(false)
    }
  }

  return (
    <section className={css.group} aria-label="订单附件">
      {props.mode !== 'detail' && (
        <div className={css.bar}>
          <strong>
            已上传 {rows.filter(uploaded).length} / {rows.length}
          </strong>
          <span>附件操作即时保存</span>
        </div>
      )}
      {productChanged && <Alert type="warning" title="产品服务已变更，请先保存修改再操作附件" />}
      <UploadConfirmDialog
        open={!!selected}
        title={
          selected
            ? (uploaded(selected) ? replaceLabel : '上传') + ' · ' + selected.AttnName
            : undefined
        }
        uploading={!!pending && !pending.removing}
        progress={progress}
        onCancel={closeUpload}
        onConfirm={(file, options) => {
          if (selected) void save(selected, { file, options })
        }}
      />
      {preview && <AttachmentPreview {...preview} close={() => setPreview(undefined)} />}
      {!rows.length && <Empty description="暂无需要审核的订单附件" />}
      {rows.map((row) => {
        const exists = uploaded(row)
        const reviewed = !!row.IsAudit
        const passed = row.AuditResult === 1
        const name = String(row.FileNameO || row.FileNameN || row.AttnName).trim()
        const canPreview = /\.(pdf|jpe?g|png|gif|webp|bmp|svg|avif|ico|apng)$/i.test(name)
        const active = pending?.id === row.Id
        const proof =
          row.ContainerId != null || ['签收凭证', '还柜凭证'].includes(String(row.AttnName))
        return (
          <div className={css.attachment} key={Number(row.Id)}>
            <div>
              <Space wrap>
                <strong>{row.AttnName}</strong>
                <Tag color={isNeedful(row) ? 'red' : 'default'}>
                  {isNeedful(row) ? '必传' : '选传'}
                </Tag>
                <Tag color={exists ? 'success' : 'default'}>{exists ? '已上传' : '待上传'}</Tag>
                {props.mode === 'detail' && exists && !proof && (
                  <Tag color={!reviewed ? 'warning' : passed ? 'success' : 'error'}>
                    {!reviewed ? '待审核' : passed ? '审核通过' : '已退回'}
                  </Tag>
                )}
              </Space>
              {exists && (
                <div>
                  <button
                    type="button"
                    className={css.previewLink}
                    title={canPreview ? '点击预览' : '点击下载'}
                    onClick={() => {
                      if (canPreview) setPreview({ id: Number(row.FormFileId), name })
                      else void downloadAttachment(row)
                    }}
                  >
                    {name}
                  </button>
                </div>
              )}
              {props.mode === 'detail' && props.renderInfo(row)}
            </div>
            <Space wrap>
              {props.mode === 'detail' && props.onAudit && !proof && !reviewed && (
                <Button
                  type="primary"
                  disabled={busy || !exists}
                  onClick={() => props.onAudit?.(row)}
                >
                  审核
                </Button>
              )}
              {readOnly ? null : proof || row.IsQuoted ? (
                <span>{proof ? '请在货柜中操作' : '已引用'}</span>
              ) : (
                <>
                  <Button
                    disabled={busy || productChanged}
                    loading={active && !pending?.removing}
                    onClick={() => setSelected(row)}
                  >
                    {exists ? replaceLabel : '上传'}
                  </Button>
                  {exists && !supplement && (
                    <Popconfirm
                      title="确认删除已上传的文件？"
                      description="文件将从文件服务删除，保留此附件项，可重新上传。"
                      okText="确认删除"
                      cancelText="取消"
                      disabled={busy || productChanged}
                      onConfirm={() => void save(row)}
                    >
                      <Button
                        danger
                        loading={active && pending?.removing}
                        disabled={busy || productChanged}
                      >
                        删除
                      </Button>
                    </Popconfirm>
                  )}
                </>
              )}
            </Space>
          </div>
        )
      })}
    </section>
  )
}
