import { useState, type ReactNode } from 'react'
import { DeleteOutlined, ReloadOutlined, UploadOutlined } from '@ant-design/icons'
import { Alert, Button, Empty, Popconfirm, Space, Tag, message } from 'antd'
import { deleteFormFile, uploadFormFile, type UploadOptions } from '@/api/formFile'
import { seaOrderFileTarget } from './attachmentTarget'
import { UploadConfirmDialog } from '@/components/UploadConfirmDialog'
import useUploadSelection from '@/components/useUploadSelection'
import { api } from '@/api'
import { readSession } from '@/session'
import {
  attachmentName,
  isNeedful,
  isOrderReview,
  needsAudit,
  newRequestId,
  post,
  root,
  type Detail,
  type Row
} from './model'
import AttachmentLink from './AttachmentLink'
import css from './Editor.module.css'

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
  const { pick, inputProps, selection, clear } = useUploadSelection<Row>()
  const [progress, setProgress] = useState(0)
  const [staged, setStaged] = useState<{ file: File; id: number }>()
  const [pending, setPending] = useState<{ id: number; removing: boolean }>()
  const rows = order.files.filter(needsAudit)
  const uploaded = (row: Row) => !!row.IsUpload && Number(row.FormFileId) > 0
  const uploadLabel = (row: Row) => (uploaded(row) ? replaceLabel : '上传')
  const uploadTitle = (row: Row) => uploadLabel(row) + ' · ' + attachmentName(row)

  function closeUpload() {
    clear()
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
          await seaOrderFileTarget(orderId),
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
        if (props.mode !== 'detail') {
          props.onSaved(
            { ...result.file, AttnName: result.file.AttnName || attachmentName(row) },
            result.rowVer
          )
        }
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

  function uploadState(row: Row) {
    const proof = row.ContainerId != null || ['签收凭证', '还柜凭证'].includes(String(row.AttnType))
    const uploadProps =
      readOnly || proof || row.IsQuoted
        ? null
        : { disabled: busy || productChanged, onClick: () => pick(row) }
    return { proof, uploadProps }
  }
  function auditTag(row: Row) {
    const reviewed = !!row.IsAudit
    const passed = row.AuditResult === 1
    return (
      <Tag color={!reviewed ? 'warning' : passed ? 'success' : 'error'}>
        {!reviewed ? '待审核' : passed ? '审核通过' : '已退回'}
      </Tag>
    )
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
      <input {...inputProps} />
      {selection && (
        <UploadConfirmDialog
          initialFile={selection.file}
          title={uploadTitle(selection.target)}
          uploading={!!pending && !pending.removing}
          progress={progress}
          onCancel={closeUpload}
          onConfirm={(file, options) => void save(selection.target, { file, options })}
        />
      )}
      {!rows.length && <Empty description="暂无需要审核的订单附件" />}
      {rows.map((row) => {
        const exists = uploaded(row)
        const reviewed = !!row.IsAudit
        const active = pending?.id === row.Id
        const { proof, uploadProps } = uploadState(row)
        return (
          <div className={css.attachment} key={Number(row.Id)}>
            <div>
              <Space wrap>
                <strong>
                  {uploadProps ? (
                    <button
                      type="button"
                      className={css.uploadName}
                      aria-label={uploadTitle(row)}
                      aria-haspopup="dialog"
                      title={uploadLabel(row)}
                      {...uploadProps}
                    >
                      {attachmentName(row)}
                    </button>
                  ) : (
                    attachmentName(row)
                  )}
                </strong>
                <Tag color={isNeedful(row) ? 'red' : 'default'}>
                  {isNeedful(row) ? '必传' : '选传'}
                </Tag>
                <Tag color={exists ? 'success' : 'default'}>{exists ? '已上传' : '待上传'}</Tag>
                {props.mode === 'detail' && exists && !proof && auditTag(row)}
              </Space>
              {exists && (
                <div>
                  <AttachmentLink row={row} />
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
              {readOnly ? null : !uploadProps ? (
                <span>{proof ? '请在货柜中操作' : '已引用'}</span>
              ) : (
                <>
                  {!exists && (
                    <Button
                      {...uploadProps}
                      loading={active && !pending?.removing}
                      className={css.uploadIcon}
                      icon={<UploadOutlined aria-hidden />}
                      aria-label="上传"
                      aria-haspopup="dialog"
                      title={uploadTitle(row)}
                    />
                  )}
                  {(!supplement || (exists && !isOrderReview(order.header))) && (
                    <Button
                      {...uploadProps}
                      disabled={!exists || uploadProps.disabled}
                      loading={exists && active && !pending?.removing}
                      className={supplement ? undefined : css.uploadIcon}
                      icon={supplement ? undefined : <ReloadOutlined aria-hidden />}
                      aria-label={replaceLabel}
                      aria-haspopup="dialog"
                      title={replaceLabel + ' · ' + attachmentName(row)}
                    >
                      {supplement ? replaceLabel : null}
                    </Button>
                  )}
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
                        className={css.deleteIcon}
                        icon={<DeleteOutlined aria-hidden />}
                        aria-label="删除"
                        title={'删除 · ' + attachmentName(row)}
                        loading={active && pending?.removing}
                        disabled={busy || productChanged}
                      />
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
