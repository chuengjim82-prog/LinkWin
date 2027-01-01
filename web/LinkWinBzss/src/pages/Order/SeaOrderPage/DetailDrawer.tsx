import { ReviewDocument, ReviewProgress, reviewItems } from './ReviewSections'
import SelectableTable from '@shared/components/DataList/SelectableTable'
import { fieldLabel } from '@/i18n/seaFields'
import { seaText } from '@/i18n/seaText'
import BackButton from '@shared/components/BackButton'
import PageDrawer from '@shared/components/PageDrawer'
import useFilePicker from '@shared/useFilePicker'
import useSeaText from './useSeaText'
import { useState, type ReactNode } from 'react'
import { Alert, Button, Descriptions, Empty, Space, Tabs, Tag, message } from 'antd'
import { isSeaRow } from '@/types/Order/SeaOrder'
import OrderAttachments from './OrderAttachments'
import OrderCosts, { useCostOptions, canHandleCosts } from './OrderCosts'
import {
  attachmentName,
  canEditOrder,
  isOrderReview,
  attachmentRows,
  requiredAttachments,
  boxActions,
  format,
  fields,
  isDelivery,
  statusName,
  statusDef,
  orderActions,
  orderDetails,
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
    message.warning(seaText('PrintWindow'))
    return
  }
  const doc = popup.document
  doc.title = seaText('ReceiptTitle') + ' ' + b.ContainerNo
  const heading = doc.createElement('h1')
  heading.textContent = seaText('DeliveryHeading')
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
    for (const value of [fieldLabel(key), format(row, key, o, d)]) {
      const cell = line.insertCell()
      cell.style.cssText = 'border:1px solid currentColor;padding:7px 12px;overflow-wrap:anywhere'
      cell.textContent = value
    }
  }
  const footer = doc.createElement('p')
  footer.textContent = seaText('DeliveryFooter')
  footer.style.marginTop = '56px'
  doc.body.appendChild(footer)
  popup.print()
}

function diff(r: Row) {
  try {
    const before: unknown = JSON.parse(String(r.BeforeJson))
    const after: unknown = JSON.parse(String(r.AfterJson))
    if (!isSeaRow(before) || !isSeaRow(after)) return seaText('Snapshot')
    return (
      <div>
        {Object.keys(after)
          .filter((k) => before[k] !== after[k])
          .map((k) => (
            <div key={k}>
              {fieldLabel(k) || k} {String(before[k] ?? '—')} → {String(after[k] ?? '—')}
            </div>
          ))}
      </div>
    )
  } catch {
    return seaText('Snapshot')
  }
}
type DetailProps = {
  d: Detail
  o: Options
  edit: (v: Edit) => void
  close: () => void
  hidden: boolean
  standalone?: 'review' | 'declare'
  syncState?: 'loading' | 'failed'
  onRetry: () => void
  onRefresh: () => Promise<void>
  focus?: number
}
function initialSection(mode: DetailProps['standalone'], showBoxes: boolean) {
  if (mode === 'review') return 'files'
  if (mode === 'declare') return 'bill'
  return showBoxes ? 'boxes' : 'header'
}

function useDetailSections({ d, o, edit, standalone, onRefresh, focus }: DetailProps) {
  const { ui, tr, actionLabel } = useSeaText()
  const [savingFile, setSavingFile] = useState(false)
  const { pick, inputProps } = useFilePicker<Edit>((file, command) => edit({ ...command, file }))
  const h = d.header
  const details = orderDetails(o, h.ServTypeId, h)
  const stage = Number(h.Status2i)
  const status = Number(h.Status1i)
  const open = canEditOrder(h.Status1i, h.Status2i)
  const active = status === 4 || (status === 30 && [30, 40, 50].includes(stage))
  const [tab, setTab] = useState<string>(() =>
    initialSection(standalone, !!(focus || active) && details.box)
  )
  function branchLabel(action: string, value: Row[string], id: Row[string]) {
    const current = statusDef(o, 'OrderStage', Number(value), h.ServTypeId, id)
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
    if (!r) return <Empty description={seaText('EmptyRecord')} />
    const keys = spec
      ? spec.replaceAll('*', '').split(' ')
      : Object.keys(r).filter((k) => fieldLabel(k) && r[k] != null)
    return (
      <Descriptions
        bordered
        size="small"
        column={{ xs: 1, sm: 2, md: 3 }}
        items={keys
          .filter((k) => details.box || k !== 'ContainerId')
          .map((k) => ({ key: k, label: fieldLabel(k), children: format(r, k, o, d) }))}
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
      <SelectableTable<Row, string>
        rowKey={(row) => String(row.Id)}
        size="small"
        pagination={false}
        scroll={{ x: 'max-content' }}
        dataSource={rows}
        initialId={rows === d.boxes && focus != null ? String(focus) : undefined}
        expandable={
          expand
            ? {
                expandedRowRender: expand,
                defaultExpandedRowKeys: focus && rows === d.boxes ? [focus] : []
              }
            : undefined
        }
        columns={[
          ...spec
            .split(' ')
            .filter((k) => details.box || k !== 'ContainerId')
            .map((k) => ({
              title: fieldLabel(k),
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
  const dictionary = useCostOptions()
  const addFee = (box?: Row) => (
    <Button
      size="small"
      disabled={!dictionary.payTypes.length}
      onClick={() => edit({ action: 'fee', box, payTypes: dictionary.payTypes })}
    >
      {seaText('AddFee')}
    </Button>
  )
  const boxRows = d.boxes
  const uploaded = (r: Row) => !!r.IsUpload && Number(r.FormFileId) > 0
  const files = attachmentRows(d)
  const uploadedCount = files.filter(uploaded).length
  const required = [...new Set(requiredAttachments(files, h).map(attachmentName))]
  const sections = [
    {
      key: 'header',
      label: seaText('BookingTab'),
      children: standalone ? (
        <ReviewDocument kind="create" d={d} o={o} />
      ) : (
        info(h, 'OrderNo CustomerName ServTypeName ServName OrderDate SaleManId OperatorId Remark')
      )
    },
    {
      key: 'bill',
      label: seaText('BillTab'),
      children: (
        <>
          {(open || (status === 2 && !d.bill)) &&
            button(
              'bill',
              d.bill || undefined,
              undefined,
              d.bill ? seaText('EditBill') : seaText('AddBill')
            )}
          {((status === 3 && d.documents.some((x) => x.AttnType === '报关单' && !x.ServStatusId)) ||
            (status === 30 && stage === 20)) &&
            button('file', undefined, undefined, seaText('UploadDeclaration'), false, '报关单')}
          {standalone ? <ReviewDocument kind="bill" d={d} o={o} /> : info(d.bill)}
        </>
      )
    },
    {
      key: 'invoice',
      label: seaText('InvoiceTab'),
      children: (
        <>
          {open &&
            button(
              'invoice',
              d.invoice || undefined,
              undefined,
              d.invoice ? seaText('EditInvoice') : seaText('AddInvoice')
            )}
          {standalone ? (
            <ReviewDocument kind="invoice" d={d} o={o} />
          ) : (
            info(d.invoice, fields.invoice)
          )}
        </>
      )
    },
    {
      key: 'goods',
      label: seaText('Goods') + ' ' + d.goods.length,
      children: (
        <>
          {open && button('goods', undefined, undefined, seaText('AddGoods'))}
          {table(
            d.goods,
            'LineNo GoodsName ContainerId GoodsSpec HsCode CountryName Unit Quantity Price Amount Currency',
            open
              ? (r) => (
                  <>
                    {button('goods', r, undefined, seaText('Edit'))}
                    {button('removeGoods', r, undefined, seaText('Remove'))}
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
      label: seaText('Container') + ' ' + boxRows.length,
      children: (
        <>
          {(open || (status === 30 && active && stage !== 50)) &&
            button('box', undefined, undefined, seaText('AddContainer'))}
          {status === 30 && active && stage !== 50 && <p>{seaText('LockNotice')}</p>}
          {table(
            boxRows,
            'ContainerNo ContainerStatus SizeType SealNo ReleasedAt SignedTime LastReturnDay ReturnedTime CloseReason',
            (b) => {
              const ops = boxActions(d, b, o)
              return (
                <>
                  {open && (
                    <>
                      {button('box', b, b, seaText('Edit'))}
                      {button('removeBox', undefined, b, seaText('Remove'))}
                    </>
                  )}
                  {ops.map((a, i) =>
                    button(
                      a,
                      undefined,
                      b,
                      a === 'advanceY' || a === 'advanceN'
                        ? branchLabel(a, b.Status2i, b.Status2Id)
                        : a === 'book' && b.Status2i === 50
                          ? seaText('Reschedule')
                          : a === 'dispatch' && b.Status2i === 55
                            ? seaText('Dispatch')
                            : undefined,
                      i === 0
                    )
                  )}
                  {!!b.DeliveryStartTime && (
                    <Button size="small" onClick={() => printReceipt(d, b, o)}>
                      {seaText('Print')}
                    </Button>
                  )}
                  {ops.includes('sign') &&
                    button('file', undefined, b, seaText('UploadDelivery'), false, '签收凭证')}
                  {ops.includes('return') &&
                    button('file', undefined, b, seaText('UploadReturn'), false, '还柜凭证')}
                  {canHandleCosts(status) && addFee(b)}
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
      label: seaText('Data') + ' ' + uploadedCount + '/' + files.length,
      children: (
        <>
          {!standalone && !!required.length && (
            <span>
              {seaText('RequiredDocs')} {required.join('、')}
            </span>
          )}
          <OrderAttachments
            mode="detail"
            order={d}
            busy={savingFile}
            onBusy={setSavingFile}
            editable={open}
            onAudit={
              o.canApprove && (isOrderReview(h) || status === 3 || status === 4)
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
                      {fieldLabel(k)} {format(row, k, o, d)}
                    </span>
                  ))}
                {!!row.NeExtract && (
                  <span>{row.IsExtract ? seaText('Extracted') : seaText('WaitingExtract')}</span>
                )}
              </Space>
            )}
          />
        </>
      )
    },
    {
      key: 'costs',
      label: seaText('Costs') + ' ' + d.costs.length,
      children: (
        <OrderCosts
          reviewing={!!standalone}
          d={d}
          o={o}
          edit={edit}
          dictionary={dictionary}
          add={addFee()}
        />
      )
    },
    {
      key: 'events',
      label: seaText('History'),
      children: table(
        details.goods
          ? d.events
          : d.events.filter(
              (event) => event.EventCode !== 'goods' && event.EventCode !== 'removeGoods'
            ),
        'OccurredAt EventCode ContainerId CreatorNic FromStatus ToStatus Remark',
        undefined,
        d.events.some((event) => event.BeforeJson && event.AfterJson) ? diff : undefined
      )
    }
  ].filter(({ key }) => (key === 'goods' ? details.goods : key === 'boxes' ? details.box : true))
  return {
    ui,
    tr,
    h,
    stage,
    status,
    tab: sections.some((s) => s.key === tab) ? tab : 'header',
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
  const { d, o, close, hidden, standalone, syncState, onRetry } = props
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
        <Tag color={statusDef(o, 'OrderStatus', status, h.ServTypeId, h.Status1Id)?.DisColor}>
          {statusName(o, 'OrderStatus', status, h.ServTypeId, h.Status1Id)}
        </Tag>
      )}
      {!syncState &&
        ((status === 3 && stage === 30) || (status === 30 && [20, 30, 40].includes(stage))) && (
          <Tag color={statusDef(o, 'OrderStage', stage, h.ServTypeId, h.Status2Id)?.DisColor}>
            {statusName(o, 'OrderStage', stage, h.ServTypeId, h.Status2Id)}
          </Tag>
        )}
    </Space>
  )
  const summary = (
    <Space wrap>
      <strong>{h.CustomerName}</strong>
      {h.ServTypeName && <>{h.ServTypeName} · </>}
      {h.ServName}
      {!standalone && <> · {isDelivery(d) ? seaText('ClearDeliver') : seaText('ClearOnly')}</>}
      {seaText('Waybill')} {d.bill?.WaybillNo || seaText('NoEntry')}
    </Space>
  )
  const controls = orderActions(d, o.canApprove, o).map((a, i) =>
    button(
      a,
      a === 'edit' ? h : undefined,
      undefined,
      a === 'advanceN' ? branchLabel(a, stage, h.Status2Id) : undefined,
      i === 0,
      undefined,
      standalone ? 'medium' : 'small'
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
              {tr('ReloadDetail', seaText('Reload'), 'Reload', 'إعادة التحميل')}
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
        {!standalone && (
          <div className={styles.summary}>
            {summary}
            <Space wrap>{controls}</Space>
          </div>
        )}
        <Tabs
          className={standalone ? styles.reviewTabs : undefined}
          tabBarGutter={standalone ? 0 : undefined}
          activeKey={tab}
          onChange={(key) => {
            if (!savingFile) setTab(key)
          }}
          items={
            standalone
              ? reviewItems(sections, standalone, d, uploadedCount + '/' + files.length)
              : sections
          }
        />
      </div>
    </>
  )
  if (standalone) {
    const [primary, ...secondary] = controls
    return (
      <section
        className={editor.editor}
        aria-label={
          standalone === 'declare'
            ? tr('DeclareOrder', '订单申报', 'Order declaration', 'تقديم البيان الجمركي')
            : tr('ReviewOrder', '订单审核', 'Order review', 'مراجعة الطلب')
        }
      >
        <div className={editor.top}>
          <div className={editor.bar}>
            <BackButton disabled={savingFile} onClick={close}>
              {tr('BackToList', seaText('List'), 'Back to list', 'العودة إلى القائمة')}
            </BackButton>
            <Space wrap className={editor.orderSummary}>
              {title}
              {!syncState && summary}
            </Space>
          </div>
        </div>
        <div className={editor.tabBody}>{body}</div>
        {!syncState && (primary || files.length > 0) && (
          <footer className={editor.footer}>
            <div className={editor.bar}>
              {files.length > 0 && <ReviewProgress files={files} uploaded={uploadedCount} />}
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
