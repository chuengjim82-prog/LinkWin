import BackButton from '@shared/components/BackButton'
import PageDrawer from '@shared/components/PageDrawer'
import useFilePicker from '@shared/useFilePicker'
import useSeaText from './useSeaText'
import { useState, type ReactNode } from 'react'
import { Alert, Button, Descriptions, Empty, Space, Table, Tabs, Tag, message } from 'antd'
import { isSeaRow } from '@/types/seaOrder'
import OrderAttachments from './OrderAttachments'
import {
  attachmentName,
  canEditOrder,
  isOrderReview,
  needsAudit,
  requiredAttachments,
  boxActions,
  format,
  fields,
  isDelivery,
  labels,
  statusName,
  statusDef,
  orderActions,
  type Detail,
  type Options,
  type Row
} from './model'
import type { Edit } from './Command'
import styles from './index.module.css'
import editor from './Editor.module.css'

function printReceipt(d: Detail, b: Row, o: Options) {
  const popup = window.open('', '_blank', 'width=820,height=950')
  if (!popup) {
    message.warning('请允许打开签收单打印窗口')
    return
  }
  const doc = popup.document
  doc.title = '海运签收单 ' + b.ContainerNo
  const heading = doc.createElement('h1')
  heading.textContent = '海运派送签收单 / Delivery Receipt'
  doc.body.style.cssText = 'padding:24px;font:16px/1.8 sans-serif'
  doc.body.appendChild(heading)
  const table = doc.createElement('table')
  table.style.cssText = 'width:100%;border-collapse:collapse'
  doc.body.appendChild(table)
  const row = { ...d.header, ...d.bill, ...b }
  for (const key of 'OrderNo WaybillNo CustomerName ContainerNo SizeType SealNo Packages GrossWeight DeliveryPlate DeliveryDriver DeliveryAddress ReceiverName ReceiverPhone SignedBy SignedTime SignedRemark'.split(
    ' '
  )) {
    const line = table.insertRow()
    for (const value of [labels[key], format(row, key, o, d)]) {
      const cell = line.insertCell()
      cell.style.cssText = 'border:1px solid currentColor;padding:7px 12px;overflow-wrap:anywhere'
      cell.textContent = value
    }
  }
  const footer = doc.createElement('p')
  footer.textContent = '收货人签字 / Signature ____________________     日期 / Date ______________'
  footer.style.marginTop = '56px'
  doc.body.appendChild(footer)
  popup.print()
}

function diff(r: Row) {
  try {
    const before: unknown = JSON.parse(String(r.BeforeJson))
    const after: unknown = JSON.parse(String(r.AfterJson))
    if (!isSeaRow(before) || !isSeaRow(after)) return '无变更快照'
    return (
      <div>
        {Object.keys(after)
          .filter((k) => before[k] !== after[k])
          .map((k) => (
            <div key={k}>
              {labels[k] || k} {String(before[k] ?? '—')} → {String(after[k] ?? '—')}
            </div>
          ))}
      </div>
    )
  } catch {
    return '无变更快照'
  }
}
type DetailProps = {
  d: Detail
  o: Options
  edit: (v: Edit) => void
  close: () => void
  hidden: boolean
  reviewing: boolean
  syncState?: 'loading' | 'failed'
  onRetry: () => void
  onRefresh: () => Promise<void>
  focus?: number
}
function useDetailSections({ d, o, edit, reviewing, onRefresh, focus }: DetailProps) {
  const { ui, tr, actionLabel } = useSeaText()
  const [savingFile, setSavingFile] = useState(false)
  const { pick, inputProps } = useFilePicker<Edit>((file, command) => edit({ ...command, file }))
  const h = d.header
  const stage = Number(h.Status1)
  const status = Number(h.Statusi)
  const open = canEditOrder(h.Statusi, h.Status1)
  const active = status === 4 || (status === 30 && [30, 40, 50].includes(stage))
  const [tab, setTab] = useState(
    focus || active
      ? 'boxes'
      : reviewing
        ? 'files'
        : status === 3 || (status === 30 && stage === 20)
          ? 'bill'
          : 'header'
  )
  function branchLabel(action: string, value: Row[string]) {
    const current = statusDef(o, 'OrderStage', Number(value), h.ServTypeId)
    const target = action === 'advanceY' ? current?.NxStatusiY : current?.NxStatusiN
    return (
      (action === 'advanceY' ? 'Y' : 'N') +
      ' → ' +
      statusName(o, 'OrderStage', Number(target), h.ServTypeId)
    )
  }
  function button(
    action: string,
    row?: Row,
    box?: Row,
    title?: string,
    primary = false,
    doc?: string,
    size: 'small' | 'medium' = 'small'
  ) {
    return (
      <Button
        disabled={savingFile}
        key={action + (doc || '')}
        type={primary ? 'primary' : 'default'}
        size={size}
        danger={[
          'advanceN',
          'cancel',
          'reject',
          'rejectDocs',
          'removeGoods',
          'removeBox',
          'portReturn'
        ].includes(action)}
        onClick={() => {
          const command = { action, row, box, doc }
          if (action === 'file') pick(command)
          else edit(command)
        }}
      >
        {title || actionLabel(action)}
      </Button>
    )
  }
  function info(r?: Row | null, spec?: string) {
    if (!r) return <Empty description="尚未录入" />
    const keys = spec
      ? spec.replaceAll('*', '').split(' ')
      : Object.keys(r).filter((k) => labels[k] && r[k] != null)
    return (
      <Descriptions
        bordered
        size="small"
        column={{ xs: 1, sm: 2, md: 3 }}
        items={keys.map((k) => ({ key: k, label: labels[k], children: format(r, k, o, d) }))}
      />
    )
  }
  function table(
    rows: Row[],
    spec: string,
    ops?: (r: Row) => ReactNode,
    expand?: (r: Row) => ReactNode
  ) {
    return (
      <Table<Row>
        rowKey="Id"
        size="small"
        pagination={false}
        scroll={{ x: 'max-content' }}
        dataSource={rows}
        rowClassName={(r) => (rows === d.boxes && focus === r.Id ? styles.focus : '')}
        expandable={
          expand
            ? {
                expandedRowRender: expand,
                defaultExpandedRowKeys: focus && rows === d.boxes ? [focus] : []
              }
            : undefined
        }
        columns={[
          ...spec.split(' ').map((k) => ({
            title: labels[k],
            key: k,
            render: (_: unknown, r: Row) => format(r, k, o, d)
          })),
          ...(ops
            ? [
                {
                  title: ui('Button.Actions'),
                  key: 'ops',
                  fixed: 'end' as const,
                  render: (_: unknown, r: Row) => <Space wrap>{ops(r)}</Space>
                }
              ]
            : [])
        ]}
      />
    )
  }
  const totals: Record<string, number> = {}
  d.costs.forEach((r) => {
    const key = format(r, 'Direction', o) + ' ' + r.Currency
    totals[key] = (totals[key] || 0) + Number(r.Amount)
  })
  const boxRows = d.boxes
  const uploaded = (r: Row) => !!r.IsUpload && Number(r.FormFileId) > 0
  const files = d.files.filter(needsAudit)
  const uploadedCount = files.filter(uploaded).length
  const required = [...new Set(requiredAttachments(files).map(attachmentName))]
  const sections = [
    {
      key: 'header',
      label: '委托',
      children: info(
        h,
        'OrderNo CustomerName ServTypeName ServName OrderDate SaleManId OperatorId Remark'
      )
    },
    {
      key: 'bill',
      label: '提单与申报',
      children: (
        <>
          {(open || (status === 2 && !d.bill)) &&
            button('bill', d.bill || undefined, undefined, d.bill ? '编辑提单' : '录入提单')}
          {(status === 3 || (status === 30 && stage === 20)) &&
            button('file', undefined, undefined, '上传报关单', false, '报关单')}
          {info(d.bill)}
        </>
      )
    },
    {
      key: 'invoice',
      label: '商业发票',
      children: (
        <>
          {open &&
            button(
              'invoice',
              d.invoice || undefined,
              undefined,
              d.invoice ? '编辑发票' : '录入发票'
            )}
          {info(d.invoice, fields.invoice)}
        </>
      )
    },
    {
      key: 'goods',
      label: '商品 ' + d.goods.length,
      children: (
        <>
          {open && button('goods', undefined, undefined, '新增商品')}
          {table(
            d.goods,
            'LineNo GoodsName ContainerId GoodsSpec HsCode CountryName Unit Quantity Price Amount Currency',
            open
              ? (r) => (
                  <>
                    {button('goods', r, undefined, '编辑')}
                    {button('removeGoods', r, undefined, '移除')}
                  </>
                )
              : undefined,
            (r) => info(r)
          )}
        </>
      )
    },
    {
      key: 'boxes',
      label: '货柜 ' + boxRows.length,
      children: (
        <>
          {(open || (status === 30 && active && stage !== 50)) &&
            button('box', undefined, undefined, '新增货柜')}
          {status === 30 && active && stage !== 50 && (
            <p>请核对柜清单，再按通知逐柜操作。首次操作后锁定清单。</p>
          )}
          {table(
            boxRows,
            'ContainerNo ContainerStatus SizeType SealNo ReleasedAt SignedTime LastReturnDay ReturnedTime CloseReason',
            (b) => {
              const ops = boxActions(d, b, o)
              return (
                <>
                  {open && (
                    <>
                      {button('box', b, b, '编辑')}
                      {button('removeBox', undefined, b, '移除')}
                    </>
                  )}
                  {ops.map((a, i) =>
                    button(
                      a,
                      undefined,
                      b,
                      a === 'advanceY' || a === 'advanceN'
                        ? branchLabel(a, b.Statusi)
                        : a === 'book' && b.Statusi === 50
                          ? '改约 / 换车'
                          : a === 'dispatch' && b.Statusi === 55
                            ? '出场派送'
                            : undefined,
                      i === 0
                    )
                  )}
                  {!!b.DeliveryStartTime && (
                    <Button size="small" onClick={() => printReceipt(d, b, o)}>
                      打印签收单
                    </Button>
                  )}
                  {ops.includes('sign') &&
                    button('file', undefined, b, '上传签收凭证', false, '签收凭证')}
                  {ops.includes('return') &&
                    button('file', undefined, b, '上传还柜凭证', false, '还柜凭证')}
                  {[3, 4, 8, 30, 90].includes(status) && button('fee', undefined, b, '录费')}
                </>
              )
            },
            (r) => info(r)
          )}
        </>
      )
    },
    {
      key: 'files',
      label: '资料 ' + uploadedCount + '/' + files.length,
      children: (
        <>
          {!!required.length && <span>审核必需资料 {required.join('、')}</span>}
          <OrderAttachments
            mode="detail"
            order={d}
            busy={savingFile}
            onBusy={setSavingFile}
            editable={open}
            onAudit={
              o.canApprove && isOrderReview(h)
                ? (row) => edit({ action: 'auditFile', row })
                : undefined
            }
            onRefresh={onRefresh}
            renderInfo={(row) => (
              <Space wrap size="small">
                {['ContainerId', 'UploadTime', 'AuditMemo', 'AuditTime', 'Remark']
                  .filter((k) => row[k] != null && row[k] !== '')
                  .map((k) => (
                    <span key={k}>
                      {labels[k]} {format(row, k, o, d)}
                    </span>
                  ))}
                {!!row.NeExtract && <span>{row.IsExtract ? '已提取' : '待提取'}</span>}
              </Space>
            )}
          />
        </>
      )
    },
    {
      key: 'costs',
      label: '费用 ' + d.costs.length,
      children: (
        <>
          <Space wrap>
            {[3, 4, 8, 30, 90].includes(status) && button('fee')}
            {Object.entries(totals).map(([key, value]) => (
              <Tag key={key}>
                {key} {Number(value.toFixed(4))}
              </Tag>
            ))}
          </Space>
          {d.fees.length > 0 && (
            <p>参考项目 {d.fees.map((x) => format(x, 'FeeItemId', o, d)).join('、')}</p>
          )}
          {table(
            d.costs,
            'Direction FeeItemId ContainerId SupplierId Quantity Unit UnitPrice TaxRate Currency Amount Remark'
          )}
        </>
      )
    },
    {
      key: 'events',
      label: '操作轨迹',
      children: table(
        d.events,
        'OccurredAt EventCode ContainerId CreatorNic FromStatus ToStatus Remark',
        undefined,
        d.events.some((event) => event.BeforeJson && event.AfterJson) ? diff : undefined
      )
    }
  ]
  return {
    ui,
    tr,
    h,
    stage,
    status,
    tab,
    setTab,
    branchLabel,
    button,
    files,
    uploadedCount,
    sections,
    savingFile,
    inputProps
  }
}
export default function DetailDrawer(props: DetailProps) {
  const { d, o, close, hidden, reviewing, syncState, onRetry } = props
  const {
    ui,
    tr,
    h,
    stage,
    status,
    tab,
    setTab,
    branchLabel,
    button,
    files,
    uploadedCount,
    sections,
    savingFile,
    inputProps
  } = useDetailSections(props)
  const title = (
    <Space wrap>
      <strong>{h.OrderNo}</strong>
      {syncState === 'loading' && <span role="status">{ui('Message.Loading')}</span>}
      {!syncState && (
        <Tag color={statusDef(o, 'OrderStatus', status, h.ServTypeId)?.DisColor}>
          {statusName(o, 'OrderStatus', status, h.ServTypeId)}
        </Tag>
      )}
      {!syncState && status === 30 && [20, 30, 40].includes(stage) && (
        <Tag color={statusDef(o, 'OrderStage', stage, h.ServTypeId)?.DisColor}>
          {statusName(o, 'OrderStage', stage, h.ServTypeId)}
        </Tag>
      )}
    </Space>
  )
  const summary = (
    <Space wrap>
      <strong>{h.CustomerName}</strong>
      {h.ServTypeName && <>{h.ServTypeName} · </>}
      {h.ServName} · {isDelivery(d) ? '清关派送' : '仅清关'} 提单 {d.bill?.WaybillNo || '待录入'}
    </Space>
  )
  const controls = orderActions(d, o.canApprove, o).map((a, i) =>
    button(
      a,
      a === 'edit' ? h : undefined,
      undefined,
      a === 'advanceN' ? branchLabel(a, stage) : undefined,
      i === 0,
      undefined,
      reviewing ? 'medium' : 'small'
    )
  )
  const body = (
    <>
      <input {...inputProps} />
      {syncState === 'failed' && (
        <Alert
          type="warning"
          showIcon
          title={tr(
            'DetailSyncFailed',
            '操作已保存，订单详情刷新失败。请重新读取后再操作。',
            'Saved. Reload the latest order details before continuing.',
            'تم الحفظ. أعد تحميل تفاصيل الطلب لمتابعة العمل.'
          )}
          action={
            <Button onClick={onRetry}>
              {tr('ReloadDetail', '重新读取', 'Reload', 'إعادة التحميل')}
            </Button>
          }
        />
      )}
      <div
        hidden={syncState === 'failed'}
        inert={syncState === 'loading'}
        aria-hidden={syncState === 'loading'}
        className={styles.detailBody}
      >
        {!reviewing && (
          <div className={styles.summary}>
            {summary}
            <Space wrap>{controls}</Space>
          </div>
        )}
        <Tabs
          className={reviewing ? styles.reviewTabs : undefined}
          tabBarGutter={reviewing ? 0 : undefined}
          activeKey={tab}
          onChange={(key) => {
            if (!savingFile) setTab(key)
          }}
          items={sections}
        />
      </div>
    </>
  )
  if (reviewing) {
    const [primary, ...secondary] = controls
    return (
      <section
        className={editor.editor}
        aria-label={tr('ReviewOrder', '订单审核', 'Order review', 'مراجعة الطلب')}
      >
        <div className={editor.top}>
          <div className={editor.bar}>
            <BackButton disabled={savingFile} onClick={close}>
              {tr('BackToList', '返回列表', 'Back to list', 'العودة إلى القائمة')}
            </BackButton>
            <Space wrap className={editor.orderSummary}>
              {title}
              {!syncState && summary}
            </Space>
          </div>
        </div>
        <div className={editor.tabBody}>{body}</div>
        {!syncState && primary && (
          <footer className={editor.footer}>
            <div className={editor.bar}>
              {files.length > 0 && (
                <span>
                  {tr('Uploaded', '已上传', 'Uploaded', 'تم الرفع')} {uploadedCount} /{' '}
                  {files.length}
                </span>
              )}
              <div className={editor.actions}>
                {secondary}
                {primary}
              </div>
            </div>
          </footer>
        )}
      </section>
    )
  }
  return (
    <PageDrawer
      open={!hidden}
      saving={savingFile}
      size="min(1180px, 98vw)"
      onClose={close}
      title={title}
    >
      {body}
    </PageDrawer>
  )
}
