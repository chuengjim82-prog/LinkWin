import { seaText } from '@/i18n/seaText'
import { loadSeaOrder } from '@/api/Order/SeaOrder'
import { useState, type ReactNode } from 'react'
import {
  AuditOutlined,
  DeleteOutlined,
  FileSyncOutlined,
  ReloadOutlined,
  UploadOutlined
} from '@ant-design/icons'
import { Alert, Button, Empty, Popconfirm, Space, Tag, Tooltip, message } from 'antd'
import type { UploadOptions } from '@/types/File/FormFile'
import { deleteFormFile, uploadFormFile } from '@/api/File/FormFile'
import { seaOrderFileTarget } from './attachmentTarget'
import { UploadConfirmDialog } from '@/components/UploadConfirmDialog'
import useUploadSelection from '@/components/useUploadSelection'
import { readSession } from '@/session'
import {
  attachmentName,
  attachmentRows,
  inUploadStage,
  isNeedful,
  isOrderReview,
  needsAudit,
  newRequestId,
  post,
  type Detail,
  type Row
} from './model'
import { isBill, isInvoice } from './useBillTask'
import useSeaText from './useSeaText'
import AttachmentLink from './AttachmentLink'
import css from './Editor.module.css'

function ReviewButton({
  row,
  disabled,
  onAudit
}: {
  row: Row
  disabled: boolean
  onAudit: (row: Row) => void
}) {
  const { tr } = useSeaText()
  const [showTip, setShowTip] = useState(false)
  const reviewed = !!row.IsAudit
  const label = reviewed
    ? tr('ReviewAgain', '重新审核', 'Review again', 'إعادة المراجعة')
    : seaText('Review')
  return (
    <Tooltip title={label + ' · ' + attachmentName(row)} open={showTip} onOpenChange={setShowTip}>
      <Button
        type={reviewed ? 'default' : 'primary'}
        className={css.reviewIcon}
        icon={reviewed ? <FileSyncOutlined aria-hidden /> : <AuditOutlined aria-hidden />}
        aria-label={label}
        aria-haspopup="dialog"
        disabled={disabled}
        onFocus={(event) => setShowTip(event.currentTarget.matches(':focus-visible'))}
        onBlur={() => setShowTip(false)}
        onClick={() => onAudit(row)}
      />
    </Tooltip>
  )
}

async function removeUploadedFile(order: Detail, row: Row) {
  // 删除文件前核对最新关联，避免旧编辑页误删已替换或已被引用的文件。
  const latest = await loadSeaOrder(Number(order.header.Id))
  const current = latest.files.find((item) => item.Id === row.Id)
  if (
    latest.header.RowVer !== order.header.RowVer ||
    !current?.IsUpload ||
    current.IsQuoted ||
    !inUploadStage(current, latest.header) ||
    current.ContainerId != null ||
    current.FormFileId !== row.FormFileId
  )
    throw new Error(seaText('Changed'))
  if (latest.files.some((item) => item.Id !== row.Id && item.FormFileId === row.FormFileId))
    throw new Error(seaText('InUse'))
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
      recognition: (row: Row) => ReactNode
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
  const { tr } = useSeaText()
  const { order, busy, onBusy } = props
  const productChanged = props.mode !== 'detail' && props.productChanged
  const supplement = props.mode === 'detail' && !props.editable
  const readOnly = [8, 9, 90, 99].includes(Number(order.header.Status1i))
  const replaceLabel = supplement ? seaText('Supplement') : seaText('Replace')
  const { pick, inputProps, selection, clear } = useUploadSelection<Row>()
  const [progress, setProgress] = useState(0)
  const [staged, setStaged] = useState<{ file: File; id: number }>()
  const [pending, setPending] = useState<{ id: number; removing: boolean }>()
  const rows = attachmentRows(order)
  const uploaded = (row: Row) => !!row.IsUpload && Number(row.FormFileId) > 0
  const uploadLabel = (row: Row) => (uploaded(row) ? replaceLabel : seaText('Upload'))
  const uploadTitle = (row: Row) => uploadLabel(row) + ' · ' + attachmentName(row)

  function closeUpload() {
    clear()
    setStaged(undefined)
    setProgress(0)
  }

  async function save(row: Row, upload?: { file: File; options: UploadOptions }) {
    const file = upload?.file
    if (busy || productChanged || pending || readOnly || (supplement && !upload)) return
    if (file?.size === 0) return message.warning(seaText('EmptyFile'))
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
        if (!(result.id > 0)) throw new Error(seaText('MissingFileId'))
        formFileId = result.id
        setStaged({ file, id: result.id })
      }
      const request = { requestId: newRequestId(), orderId, rowVer: order.header.RowVer }
      if (supplement) {
        // 非编辑阶段沿用补传命令，保留之前的文件和审核结果。
        await post<number>('command', {
          ...request,
          action: 'file',
          containerId: row.ContainerId ?? undefined,
          containerVersion: order.boxes.find((b) => b.Id === row.ContainerId)?.RowVer,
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
      message.success(file ? seaText('UploadedFile') : seaText('RemovedFile'))
    } catch (error) {
      if (fileDeleted) message.error(seaText('Unconfirmed'))
      else message.error(error instanceof Error ? error.message : seaText('Failed'))
    } finally {
      setPending(undefined)
      onBusy(false)
    }
  }

  function uploadState(row: Row) {
    const proof =
      !row.ServStatusId &&
      (row.ContainerId != null || ['签收凭证', '还柜凭证'].includes(String(row.AttnType)))
    const uploadProps =
      readOnly ||
      row.StageReadOnly ||
      proof ||
      row.IsQuoted ||
      (row.ServStatusId && row.ContainerId == null && row.ServStatusId !== order.header.Status2Id)
        ? null
        : { disabled: busy || productChanged, onClick: () => pick(row) }
    return { proof, uploadProps }
  }
  function billAction(row: Row, proof: boolean) {
    return (
      props.mode !== 'detail' &&
      !readOnly &&
      !row.StageReadOnly &&
      !proof &&
      !productChanged &&
      uploaded(row) &&
      props.recognition(row)
    )
  }
  function billNotice(row: Row, proof: boolean) {
    return (
      props.mode !== 'detail' &&
      (isBill(row) || isInvoice(row)) &&
      !readOnly &&
      !row.StageReadOnly &&
      !proof
    )
  }
  function uploadActions(
    row: Row,
    uploadProps: ReturnType<typeof uploadState>['uploadProps'],
    proof: boolean
  ) {
    const active = pending?.id === row.Id
    const exists = uploaded(row)
    return readOnly ||
      row.StageReadOnly ||
      (!uploadProps && !proof && !row.IsQuoted) ? null : !uploadProps ? (
      <span>{proof ? seaText('EditInBox') : seaText('Referenced')}</span>
    ) : (
      <>
        {!exists && (
          <Button
            {...uploadProps}
            loading={active && !pending?.removing}
            className={css.uploadIcon}
            icon={<UploadOutlined aria-hidden />}
            aria-label={seaText('Upload')}
            aria-haspopup="dialog"
            title={uploadTitle(row)}
          />
        )}
        {(!supplement || (exists && (!isOrderReview(order.header) || !!row.ServStatusId))) && (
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
            title={seaText('DeleteQuestion')}
            description={seaText('DeleteBody')}
            okText={seaText('ConfirmDelete')}
            cancelText={seaText('Cancel')}
            disabled={busy || productChanged}
            onConfirm={() => void save(row)}
          >
            <Button
              danger
              className={css.deleteIcon}
              icon={<DeleteOutlined aria-hidden />}
              aria-label={seaText('Delete')}
              title={seaText('Delete') + ' · ' + attachmentName(row)}
              loading={active && pending?.removing}
              disabled={busy || productChanged}
            />
          </Popconfirm>
        )}
      </>
    )
  }
  function auditTag(row: Row) {
    const reviewed = !!row.IsAudit
    const passed = row.AuditResult === 1
    return (
      <Tag color={!reviewed ? 'warning' : passed ? 'success' : 'error'}>
        {!reviewed ? seaText('Pending') : passed ? seaText('Passed') : seaText('Returned')}
      </Tag>
    )
  }
  return (
    <section className={css.group} aria-label={seaText('Attachments')}>
      {props.mode !== 'detail' && (
        <div className={css.bar}>
          <strong>
            {seaText('Uploaded')} {rows.filter(uploaded).length} / {rows.length}
          </strong>
          <span>{seaText('SaveNow')}</span>
        </div>
      )}
      {productChanged && <Alert type="warning" title={seaText('ProductChanged')} />}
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
      {!rows.length && <Empty description={seaText('EmptyAttachments')} />}
      {rows.map((row) => {
        const exists = uploaded(row)
        const { proof, uploadProps } = uploadState(row)
        return (
          <div className={css.attachment} key={String(row.Id) + '-' + String(row.ContainerId)}>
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
                {row.ContainerId != null && (
                  <Tag color="blue">
                    {order.boxes.find((b) => b.Id === row.ContainerId)?.ContainerNo ||
                      '#' + row.ContainerId}
                  </Tag>
                )}
                {!!row.StageReadOnly && (
                  <Tag>{tr('PreviousUpload', '历史资料', 'Previous upload', 'مرفق سابق')}</Tag>
                )}
                <Tag color={isNeedful(row) ? 'red' : 'default'}>
                  {isNeedful(row) ? seaText('Required') : seaText('Optional')}
                </Tag>
                <Tag color={exists ? 'success' : 'default'}>
                  {exists ? seaText('Uploaded') : seaText('AwaitingFile')}
                </Tag>
                {props.mode === 'detail' && exists && !proof && needsAudit(row) && auditTag(row)}
              </Space>
              {exists && (
                <div>
                  <AttachmentLink row={row} />
                </div>
              )}
              {billNotice(row, proof) && (
                <small>
                  {tr(
                    'AiAuto',
                    '上传后自动提交至百炼识别，可在此核对结果',
                    'Uploaded documents are sent to Bailian for recognition. Review results here.',
                    'تُرسل الوثيقة إلى Bailian للتعرف بعد الرفع. راجع النتيجة هنا.'
                  )}
                </small>
              )}
              {props.mode === 'detail' && props.renderInfo(row)}
            </div>
            <Space wrap>
              {props.mode === 'detail' &&
                props.onAudit &&
                !proof &&
                !row.StageReadOnly &&
                needsAudit(row) &&
                (isOrderReview(order.header) || !!row.ServStatusId) && (
                  <ReviewButton row={row} disabled={busy || !exists} onAudit={props.onAudit} />
                )}
              {billAction(row, proof)}
              {uploadActions(row, uploadProps, proof)}
            </Space>
          </div>
        )
      })}
    </section>
  )
}
