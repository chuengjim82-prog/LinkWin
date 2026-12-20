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
  fields,
  labels,
  statusName,
  statusDef,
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
import styles from './Sea.module.css'
import css from './Editor.module.css'

const groups = {
  create: [
    ['委托信息', 'CustomerId OrderDate CsRefNo'],
    ['业务安排', 'ServTypeId ServNameId Remark']
  ],
  bill: [
    [
      '提单与船期',
      'WaybillNo BookingNo CarrierId Vessel VoyageNo OriginPortId DestPortId CustomsPortId ETD ETA ArrivedAt DischargedAt ManifestConfirmedAt'
    ],
    ['货量', 'Packages GrossWeight Volume'],
    [
      '收发货人',
      'ShipperName ShipperAddress ConsigneeId ConsigneeName ConsigneeAddress VatNo Remark'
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
type Props = {
  d?: Detail
  o: Options
  initial: Tab
  initialLine?: number
  fromDetail?: boolean
  close: () => void
  saved: (id: number) => void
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
  const [tab, setTab] = useState(initial)
  const [detail, setDetail] = useState(initialLine)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)
  const [requestId] = useState(newRequestId)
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
  function changeTab(t: Tab) {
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
    if (k === 'ConsigneeId' && value) {
      const r = o.consignees.find((x) => x.Id === value)
      if (r)
        Object.assign(updated, {
          ConsigneeName: r.NameEn,
          ConsigneeAddress: r.Address,
          VatNo: r.CustVatNo
        })
    }
    if (tab === 'goods' && ['Quantity', 'Price'].includes(k)) {
      updated.Amount =
        updated.Quantity != null && updated.Price != null
          ? Number((Number(updated.Quantity) * Number(updated.Price)).toFixed(4))
          : null
    }
    if (tab === 'goods' || tab === 'box') {
      setDraft({
        ...draft,
        [tab]: draft[tab].map((r) => (r.id === row.id ? (updated as Line) : r))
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
    if (options)
      return (
        <Select
          {...props}
          allowClear
          showSearch={{ optionFilterProp: 'label' }}
          placeholder={k === 'ContainerId' ? (bulk ? '无需分柜' : '待分柜') : ui('Form.Select')}
          value={v ?? undefined}
          onChange={set}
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
        maxLength={k === 'Currency' ? 3 : k === 'CsRefNo' ? 50 : 500}
        placeholder={k === 'Currency' ? 'SAR' : '请输入'}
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
              <Popconfirm title={'移除此行' + name + '？'} onConfirm={() => remove(r)}>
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
  async function save() {
    if (busy) return
    const invalid = validate(draft, locked)
    if (invalid) {
      changeTab(invalid.tab)
      setError(invalid.text)
      return
    }
    setBusy(true)
    try {
      const id = await post<number>('save', payload(draft, requestId, d))
      message.success('海运订单已保存')
      saved(id)
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className={css.editor}>
      {holder}
      <div className={css.top}>
        <div className={css.bar}>
          <BackButton disabled={busy} onClick={leave}>
            {fromDetail ? '返回详情' : '返回列表'}
          </BackButton>
          <Space wrap className={css.orderSummary ?? ''}>
            <strong>{d?.header.OrderNo || '新增海运订单'}</strong>
            <Tag color={statusDef(o, 'OrderStatus', Number(d?.header.Statusi ?? 10))?.DisColor}>
              {statusName(o, 'OrderStatus', Number(d?.header.Statusi ?? 10))}
            </Tag>
            <span>{customer || '未选择客户'}</span>
            <span>提单 {draft.bill.WaybillNo || '待录入'}</span>
          </Space>
        </div>
        <div className={styles.nav}>
          <div className={styles.primary} role="group" aria-label="订单资料">
            {(Object.keys(tabs) as Tab[]).map((t) => (
              <button key={t} aria-pressed={tab === t} onClick={() => changeTab(t)}>
                <span>
                  {tabs[t]}
                  {(t === 'box' || t === 'goods') && draft[t].length > 0 && (
                    <b>{draft[t].length}</b>
                  )}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
      <Form component={false} layout="vertical" disabled={busy}>
        {tab === 'box' || tab === 'goods' ? (
          list(tab)
        ) : (
          <>
            {tab === 'create' && locked && (
              <Alert
                type="info"
                title="执行中的订单的委托信息只读，可补充提单、发票、货柜和商品。"
              />
            )}
            {tab === 'create' && !locked && !o.customers.length && (
              <Alert type="warning" title="请先在客户管理中添加并启用客户" />
            )}
            {groups[tab].map(([heading, spec]) => (
              <section key={heading} className={css.group}>
                <h3>{heading}</h3>
                <div className={css.grid}>{spec.split(' ').map((k) => field(draft[tab], k))}</div>
              </section>
            ))}
          </>
        )}
      </Form>
      <footer className={css.footer}>
        {error && <Alert type="error" title={error} closable onClose={() => setError('')} />}
        <div className={css.bar}>
          <Space wrap size={12}>
            <span>
              发票 {draft.invoice.Currency} {draft.invoice.TtlAmount ?? '—'}
            </span>
            <span>商品 {summary.amount || '—'}</span>
            {summary.notes.length > 0 && <Tag color="orange">{summary.notes.length} 项待核对</Tag>}
          </Space>
          <Space wrap>
            <small>{dirty ? '未保存' : ''}</small>
            <Button
              disabled={busy}
              onClick={() => {
                const invalid = validate(draft, locked)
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
            <Button type="primary" loading={busy} onClick={save}>
              {d ? '保存修改' : '保存订单'}
            </Button>
          </Space>
        </div>
      </footer>
    </section>
  )
}
