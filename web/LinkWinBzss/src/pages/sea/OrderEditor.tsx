import EditorDrawer from '@shared/components/EditorDrawer'
import PageDrawer from '@shared/components/PageDrawer'
import useLanguage from '@shared/i18n/useLanguage'
import BackButton from '@shared/components/BackButton'
import { useRef, useState } from 'react'
import {
  Alert,
  Button,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Tag,
  message
} from 'antd'
import dayjs from 'dayjs'
import DataList from '@shared/components/DataList'
import {
  consigneeFields,
  fields,
  labels,
  statusName,
  statusDef,
  missingRequiredAttachments,
  newRequestId,
  option,
  post,
  source,
  type Detail,
  type Options,
  type Row,
  type Value
} from './model'
import { checks, init, keys, payload, tabs, validate, type Line, type Tab } from './editor'
import OrderAttachments from './OrderAttachments'
import styles from './Sea.module.css'
import css from './Editor.module.css'

const editorTabs = { ...tabs, attachments: '订单附件' }
type EditorTab = keyof typeof editorTabs
const tabOrder: EditorTab[] = ['create', 'attachments', 'bill', 'invoice', 'box', 'goods']

const groups = {
  create: [
    ['委托信息', 'CustomerId OrderDate'],
    ['业务安排', 'ServTypeId ServNameId CustAgentId Remark']
  ],
  bill: [
    [
      '提单与船期',
      'WaybillNo BookingNo CarrierId Vessel VoyageNo OriginPortId DestPortId CustomsPortId ETD ETA ArrivedAt DischargedAt ManifestConfirmedAt'
    ],
    ['货量', 'Packages GrossWeight Volume'],
    [
      '收发货人',
      'ConsigneeId ConsigneeName ConsigneeAddress VatNo ShipperName ShipperAddress Remark'
    ]
  ],
  invoice: [
    ['发票信息', 'InvoiceNo InvoiceDate Exporter BussType TransType DealDetails'],
    ['金额与凭证', 'Currency TtlAmount IsPaymentVoucher Remark']
  ]
}
const main = {
  box: ['ContainerNo', 'SizeType', 'SealNo', 'Packages', 'GrossWeight', 'Volume'],
  goods: ['GoodsName', 'ContainerId', 'Quantity', 'Price', 'Amount', 'Currency']
}
const numeric =
  'Packages LineNo Quantity Price Amount TtlAmount GrossWeight GWeight NWeight Measurement Volume'.split(
    ' '
  )
const caption = (k: string) =>
  labels[k] +
  (['GrossWeight', 'NWeight', 'GWeight'].includes(k)
    ? ' (kg)'
    : ['Volume', 'Measurement'].includes(k)
      ? ' (m³)'
      : '')
type SaveAction = 'save' | 'submit-review'
type Props = {
  d?: Detail
  o: Options
  loadingOptions: boolean
  optionsError?: string
  onReloadOptions: () => void
  onReloadOrder: () => Promise<Detail>
  onAttachmentSaved: (file: Row, rowVer: string) => void
  initial: Tab
  initialLine?: number
  fromDetail?: boolean
  close: () => void
  saved: (id: number, action: SaveAction) => void
}
function appendLine(draft: ReturnType<typeof init>, t: 'box' | 'goods', id: number) {
  const rows = draft[t]
  const line =
    t === 'box'
      ? { id }
      : {
          id,
          Quantity: 1,
          Currency: draft.invoice.Currency || 'SAR',
          LineNo: 1 + rows.reduce((n, r) => Math.max(n, Number(r.LineNo ?? 0)), 0)
        }
  return { ...draft, [t]: [...rows, line] }
}
export default function OrderEditor({
  d,
  o,
  loadingOptions,
  optionsError,
  onReloadOptions,
  onReloadOrder,
  onAttachmentSaved,
  initial,
  initialLine,
  fromDetail,
  close,
  saved
}: Props) {
  const { ui } = useLanguage()
  const [draft, setDraft] = useState(() => {
    const data = init(d)
    return initialLine === -1 && (initial === 'box' || initial === 'goods')
      ? appendLine(data, initial, -1)
      : data
  })
  const [tab, setTab] = useState<EditorTab>(initial)
  const [detail, setDetail] = useState(initialLine)
  const [dirty, setDirty] = useState(false)
  const [pending, setPending] = useState<SaveAction | 'reload' | 'attachment'>()
  const [needsReload, setNeedsReload] = useState(false)
  const busy = pending !== undefined || needsReload
  const canSubmit = d?.header.Statusi === 1 || d?.header.Statusi === 10
  const [requestId, setRequestId] = useState(newRequestId)
  const [error, setError] = useState('')
  const next = useRef(initialLine === -1 ? -2 : -1)
  const locked = d?.header.Statusi === 30
  const bulk = o.types.find((r) => r.Id === draft.create.ServTypeId)?.Code === 'XZC'
  const summary = checks(draft, bulk)
  const customer =
    o.customers.find((r) => r.Id === draft.create.CustomerId)?.NameCn ?? d?.header.CustomerName
  const [modal, holder] = Modal.useModal()
  function leave() {
    if (!dirty) return close()
    modal.confirm({
      title: '放弃未保存的修改？',
      okText: '放弃修改',
      cancelText: '继续编辑',
      onOk: close
    })
  }
  function changeTab(t: EditorTab) {
    setDetail(undefined)
    setTab(t)
    setError('')
  }
  function mark() {
    setDirty(true)
    setError('')
  }
  function update(row: Row, k: string, value: Value) {
    mark()
    const updated: Row = { ...row, [k]: value }
    if (k === 'ConsigneeId') Object.assign(updated, consigneeFields(o.consignees, value))
    if (tab === 'goods' && ['Quantity', 'Price'].includes(k)) {
      updated.Amount =
        updated.Quantity != null && updated.Price != null
          ? Number((Number(updated.Quantity) * Number(updated.Price)).toFixed(4))
          : null
    }
    if (tab === 'goods' || tab === 'box') {
      setDraft({
        ...draft,
        [tab]: draft[tab].map((r) => (r.id === row.id ? { ...updated, id: r.id } : r))
      })
    } else setDraft({ ...draft, [tab]: updated })
  }
  function control(row: Row, k: string) {
    const v = row[k]
    const set = (value: Value) => update(row, k, value ?? null)
    const props = {
      'aria-label': caption(k),
      disabled: busy || (tab === 'create' && locked),
      style: { width: '100%' }
    }
    const options: Row[] | undefined =
      k === 'ContainerId' ? draft.box.map((r) => ({ ...r, Id: r.id })) : source(k, o)
    const reloadIfEmpty = k === 'CustAgentId' || k === 'CarrierId' || k === 'ConsigneeId'
    if (options)
      return (
        <Select
          {...props}
          allowClear
          loading={reloadIfEmpty && loadingOptions}
          onOpenChange={(open) => {
            if (open && reloadIfEmpty && !options.length && !loadingOptions) onReloadOptions()
          }}
          showSearch={{ optionFilterProp: 'label' }}
          placeholder={k === 'ContainerId' ? (bulk ? '无需分柜' : '待分柜') : ui('Form.Select')}
          value={
            (k === 'ServTypeId' || k === 'ConsigneeId') && v === 0 ? undefined : (v ?? undefined)
          }
          onChange={set}
          onSelect={(id) => {
            // 再次选择同一主体时 Select 不触发 onChange，只补空白税号。
            if (k !== 'ConsigneeId' || id !== v || row.VatNo) return
            const { VatNo } = consigneeFields(o.consignees, id)
            if (VatNo) update(row, 'VatNo', VatNo)
          }}
          options={options.map((r) => ({
            ...option(r),
            disabled:
              k === 'ServNameId' &&
              (!r.IsSale || !r.IsActived || !String(r.Parts).split(',').includes('HYCG'))
          }))}
        />
      )
    if (k === 'IsPaymentVoucher')
      return (
        <Select
          {...props}
          allowClear
          value={v == null ? undefined : String(v)}
          onChange={(x) => set(x == null ? null : x === 'true')}
          options={[
            { label: '是', value: 'true' },
            { label: '否', value: 'false' }
          ]}
        />
      )
    const time = k.endsWith('At') || k === 'ETD' || k === 'ETA'
    if (time || k.endsWith('Date'))
      return (
        <DatePicker
          {...props}
          value={v ? dayjs(String(v)) : null}
          showTime={time}
          format={time ? 'YYYY-MM-DD HH:mm' : 'YYYY-MM-DD'}
          onChange={(x) => set(x ? x.format(time ? 'YYYY-MM-DDTHH:mm:ss' : 'YYYY-MM-DD') : null)}
        />
      )
    if (numeric.includes(k) || k.endsWith('Id')) {
      const integer = k.endsWith('Id') || k === 'Packages' || k === 'LineNo'
      return (
        <InputNumber
          {...props}
          min={integer ? 1 : 0}
          max={k === 'OriginPortId' || k === 'DestPortId' ? 2147483647 : undefined}
          controls={false}
          precision={integer ? 0 : undefined}
          value={v == null ? null : Number(v)}
          onChange={set}
        />
      )
    }
    if (k === 'Remark')
      return (
        <Input.TextArea
          {...props}
          autoSize={{ minRows: 2, maxRows: 5 }}
          value={String(v ?? '')}
          onChange={(e) => set(e.target.value)}
        />
      )
    return (
      <Input
        {...props}
        allowClear
        maxLength={k === 'Currency' ? 3 : 500}
        placeholder={
          k === 'VatNo' && row.ConsigneeId && !consigneeFields(o.consignees, row.ConsigneeId).VatNo
            ? '未登记税号，可手动填写'
            : k === 'Currency'
              ? 'SAR'
              : '请输入'
        }
        value={String(v ?? '')}
        onChange={(e) => set(k === 'Currency' ? e.target.value.toUpperCase() : e.target.value)}
      />
    )
  }
  function field(row: Row, k: string) {
    return (
      <Form.Item
        key={k}
        className={k === 'Remark' ? css.wide : undefined}
        label={caption(k)}
        required={fields[tab].includes(k + '*')}
      >
        {control(row, k)}
      </Form.Item>
    )
  }
  function list(t: 'box' | 'goods') {
    const rows = draft[t],
      name = t === 'box' ? '货柜' : '商品'
    const selected = rows.find((r) => r.id === detail)
    function add() {
      const id = next.current--
      mark()
      setDraft(appendLine(draft, t, id))
      setDetail(id)
    }
    function remove(row: Line) {
      if (t === 'box' && draft.goods.some((g) => g.ContainerId === row.id))
        return message.warning('请先重新分配该柜的商品')
      if (
        t === 'box' &&
        [...(d?.files ?? []), ...(d?.costs ?? [])].some((r) => r.ContainerId === row.id)
      )
        return message.warning('该柜已有附件或费用')
      mark()
      setDraft({ ...draft, [t]: rows.filter((r) => r.id !== row.id) })
    }
    return (
      <div className={css.list}>
        <div className={css.strip}>
          <span>
            {t === 'box'
              ? bulk
                ? '散装船无需分柜'
                : summary.boxes
              : '商品合计 ' + (summary.amount || '—')}
          </span>
          <Button type="primary" onClick={add}>
            {ui('Button.Create')}
            {name}
          </Button>
        </div>
        <DataList<Line>
          key={t}
          dataSource={rows}
          columns={[
            { key: 'id', title: '序号', width: 56, render: (r) => rows.indexOf(r) + 1 },
            ...main[t].map((k) => ({
              key: k,
              title: caption(k),
              width: ['ContainerNo', 'GoodsName', 'ContainerId'].includes(k) ? 195 : 125,
              render: (r: Line) => control(r, k)
            }))
          ]}
          cardContent={(row, buttons) => (
            <div className={css.card}>
              <div className={css.cardFields}>{main[t].map((k) => field(row, k))}</div>
              {buttons}
            </div>
          )}
          actions={(r) => (
            <Space size={2}>
              <Button type="link" size="small" onClick={() => setDetail(r.id)}>
                {ui('Button.More')}
              </Button>
              <Popconfirm title={'移除此行' + name + '？'} onConfirm={() => void remove(r)}>
                <Button danger size="small" type="link">
                  移除
                </Button>
              </Popconfirm>
            </Space>
          )}
        />
        <PageDrawer
          title={name + '明细 · 第 ' + (selected ? rows.indexOf(selected) + 1 : 0) + ' 行'}
          open={!!selected}
          onClose={() => setDetail(undefined)}
          size="min(620px,100vw)"
          extra={
            <Button type="primary" onClick={() => setDetail(undefined)}>
              完成
            </Button>
          }
        >
          {selected && <div className={css.more}>{keys(t).map((k) => field(selected, k))}</div>}
        </PageDrawer>
      </div>
    )
  }
  async function reloadSavedOrder() {
    setPending('reload')
    try {
      // 同步版本号和新增明细的正式 ID，保留当前页签。
      const latest = await onReloadOrder()
      setDraft(init(latest))
      setRequestId(newRequestId())
      setNeedsReload(false)
    } catch {
      setNeedsReload(true)
    } finally {
      setPending(undefined)
    }
  }
  function checkAttachments() {
    if (!d || draft.create.ServNameId !== d.header.ServNameId) return true
    const missing = missingRequiredAttachments(d.files)
    if (!missing.length) return true
    changeTab('attachments')
    setError('提交审核前请上传必传附件：' + missing.join('、'))
    return false
  }
  async function save(action: SaveAction) {
    if (busy || (action === 'submit-review' && (!canSubmit || !checkAttachments()))) return
    const invalid = validate(draft, locked, action === 'submit-review')
    if (invalid) {
      changeTab(invalid.tab)
      setError(invalid.text)
      return
    }
    setPending(action)
    setError('')
    try {
      const id = await post<number>(action, payload(draft, requestId, d))
      message.success(action === 'submit-review' ? '海运订单已提交审核' : '海运订单已保存')
      setDirty(false)
      saved(id, action)
      if (d && action === 'save') await reloadSavedOrder()
    } catch (e) {
      setError(e instanceof Error ? e.message : '保存失败，请重试')
    } finally {
      setPending(undefined)
    }
  }
  const form = (
    <Form component={false} layout="vertical" disabled={busy}>
      {optionsError && (
        <Alert
          type="warning"
          title={optionsError}
          action={
            <Button loading={loadingOptions} onClick={onReloadOptions}>
              {ui('Button.Reload')}
            </Button>
          }
        />
      )}
      {tab === 'attachments' ? (
        d && (
          <OrderAttachments
            order={d}
            productChanged={draft.create.ServNameId !== d.header.ServNameId}
            busy={busy}
            onBusy={(value) => {
              if (value) setError('')
              setPending(value ? 'attachment' : undefined)
            }}
            onSaved={onAttachmentSaved}
          />
        )
      ) : tab === 'box' || tab === 'goods' ? (
        list(tab)
      ) : (
        <>
          {tab === 'create' && locked && (
            <Alert type="info" title="执行中的订单的委托信息只读，可补充提单、发票、货柜和商品。" />
          )}
          {tab === 'create' &&
            !locked &&
            !loadingOptions &&
            !optionsError &&
            !o.customers.length && <Alert type="warning" title="请先在客户管理中添加并启用客户" />}
          {groups[tab].map(([heading, spec]) => (
            <section key={heading} className={css.group}>
              <h3>{heading}</h3>
              <div className={css.grid}>{spec.split(' ').map((k) => field(draft[tab], k))}</div>
            </section>
          ))}
        </>
      )}
    </Form>
  )
  if (!d) {
    return (
      <EditorDrawer
        title="新增海运订单"
        width={620}
        mobileDrawer
        saving={busy}
        onCancel={leave}
        error={error}
        submit={
          <Button type="primary" loading={busy} onClick={() => void save('save')}>
            保存订单
          </Button>
        }
      >
        {holder}
        <div className={css.createForm}>{form}</div>
      </EditorDrawer>
    )
  }
  return (
    <section className={css.editor}>
      {holder}
      <div className={css.top}>
        <div className={css.bar}>
          <BackButton disabled={pending !== undefined} onClick={leave}>
            {fromDetail ? '返回详情' : '返回列表'}
          </BackButton>
          <Space wrap className={css.orderSummary ?? ''}>
            <strong>{d.header.OrderNo}</strong>
            <Tag
              color={
                statusDef(o, 'OrderStatus', Number(d.header.Statusi), d.header.ServTypeId)?.DisColor
              }
            >
              {statusName(o, 'OrderStatus', Number(d.header.Statusi), d.header.ServTypeId)}
            </Tag>
            <span>{customer || '未选择客户'}</span>
            <span>提单 {draft.bill.WaybillNo || '待录入'}</span>
          </Space>
        </div>
        <div className={styles.nav}>
          <div className={styles.primary} role="group" aria-label="订单资料">
            {tabOrder.map((t) => (
              <button
                key={t}
                disabled={pending === 'attachment'}
                aria-pressed={tab === t}
                onClick={() => changeTab(t)}
              >
                <span>
                  {editorTabs[t]}
                  {(t === 'box' || t === 'goods') && draft[t].length > 0 && (
                    <b>{draft[t].length}</b>
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      {form}
      <footer className={css.footer}>
        {needsReload && (
          <Alert
            type="warning"
            title="修改已保存，读取最新订单失败。请重新读取后继续编辑。"
            action={
              <Button loading={pending === 'reload'} onClick={() => void reloadSavedOrder()}>
                重新读取
              </Button>
            }
          />
        )}
        {error && <Alert type="error" title={error} closable onClose={() => setError('')} />}
        <div className={css.bar}>
          <Space wrap size={12}>
            <span>
              发票 {draft.invoice.Currency} {draft.invoice.TtlAmount ?? '—'}
            </span>
            <span>商品 {summary.amount || '—'}</span>
            {summary.notes.length > 0 && <Tag color="orange">{summary.notes.length} 项待核对</Tag>}
            {dirty && <small>未保存</small>}
          </Space>
          <div className={css.actions}>
            <Button
              disabled={busy}
              onClick={() => {
                if (canSubmit && !checkAttachments()) return
                const invalid = validate(draft, locked, canSubmit)
                if (invalid) {
                  changeTab(invalid.tab)
                  setError(invalid.text)
                  return
                }
                modal.info({
                  title: '资料核对',
                  content: summary.notes.length
                    ? summary.notes.map((n) => <p key={n}>{n}</p>)
                    : '当前已填资料未发现差异',
                  okText: '返回编辑'
                })
              }}
            >
              提交前检查
            </Button>
            <Button
              type={canSubmit ? 'default' : 'primary'}
              disabled={busy}
              loading={pending === 'save'}
              onClick={() => void save('save')}
            >
              保存修改
            </Button>
            {canSubmit && (
              <Button
                type="primary"
                disabled={busy}
                loading={pending === 'submit-review'}
                onClick={() => void save('submit-review')}
              >
                提交审核
              </Button>
            )}
          </div>
        </div>
      </footer>
    </section>
  )
}
