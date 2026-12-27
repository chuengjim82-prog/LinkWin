import EditorDrawer from '@shared/components/EditorDrawer'
import useLanguage from '@shared/i18n/useLanguage'
import BackButton from '@shared/components/BackButton'
import {
  AccountBookOutlined,
  ContainerOutlined,
  FileTextOutlined,
  PaperClipOutlined,
  ProductOutlined,
  ProfileOutlined
} from '@ant-design/icons'
import { useRef, useState } from 'react'
import { Alert, Button, Form, Modal, Space, Tag, message } from 'antd'
import {
  statusName,
  statusDef,
  missingRequiredAttachments,
  newRequestId,
  post,
  type Detail,
  type Options,
  type Row
} from './model'
import { checks, init, payload, tabs, validate, type Tab } from './editor'
import OrderAttachments from './OrderAttachments'
import css from './Editor.module.css'
import { useOrderFields } from './useOrderFields'

const editorTabs = { ...tabs, attachments: '订单附件' }
type EditorTab = keyof typeof editorTabs
const tabOrder = [
  ['create', ProfileOutlined],
  ['attachments', PaperClipOutlined],
  ['bill', FileTextOutlined],
  ['invoice', AccountBookOutlined],
  ['box', ContainerOutlined],
  ['goods', ProductOutlined]
] as const

// 提交校验也会切换页签，窄屏下只滚动页签栏，不移动表单。
function revealTab(button: HTMLButtonElement | null) {
  const bar = button?.parentElement
  if (!bar || !button) return
  const observer = new ResizeObserver(() => {
    if (bar.scrollWidth <= bar.clientWidth) return
    const item = button.getBoundingClientRect()
    const bounds = bar.getBoundingClientRect()
    if (item.left < bounds.left) bar.scrollLeft += item.left - bounds.left
    if (item.right > bounds.right) bar.scrollLeft += item.right - bounds.right
  })
  observer.observe(bar)
  observer.observe(button)
  return () => observer.disconnect()
}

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
  const [draft, setDraft] = useState(() => init(d))
  const footer = useRef<HTMLElement>(null)
  const [tab, setTab] = useState<EditorTab>(initial)
  const [dirty, setDirty] = useState(false)
  const [pending, setPending] = useState<SaveAction | 'check' | 'reload' | 'attachment'>()
  const [needsReload, setNeedsReload] = useState(false)
  const busy = pending !== undefined || needsReload
  const canSubmit = d?.header.Statusi === 1 || d?.header.Statusi === 10
  const [requestId, setRequestId] = useState(newRequestId)
  const [error, setError] = useState('')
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
    openLine()
    setTab(t)
    setError('')
  }
  function mark() {
    setDirty(true)
    setError('')
  }
  const { openLine, field, list } = useOrderFields({
    d,
    o,
    loadingOptions,
    onReloadOptions,
    initial,
    initialLine,
    draft,
    setDraft,
    tab,
    footer,
    busy,
    locked,
    bulk,
    summary,
    mark
  })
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
  async function checkDraft(forReview: boolean) {
    if (forReview && d && draft.create.ServNameId === d.header.ServNameId) {
      const missing = missingRequiredAttachments(d.files)
      if (missing.length) {
        changeTab('attachments')
        setError('提交审核前请上传必传附件：' + missing.join('、'))
        return false
      }
    }
    const invalid = await validate(draft, locked, forReview, d)
    if (invalid) {
      changeTab(invalid.tab)
      setError(invalid.text)
      return false
    }
    return true
  }
  async function runAction(action: SaveAction | 'check') {
    if (busy || (action === 'submit-review' && !canSubmit)) return
    setPending(action)
    setError('')
    try {
      if (!(await checkDraft(action !== 'save' && canSubmit))) return
      if (action === 'check') {
        modal.info({
          title: '资料核对',
          content: summary.notes.length
            ? summary.notes.map((n) => <p key={n}>{n}</p>)
            : '当前已填资料未发现差异',
          okText: '返回编辑'
        })
        return
      }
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
          <Button type="primary" loading={busy} onClick={() => void runAction('save')}>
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
        <div className={css.tabs} role="group" aria-label="订单资料">
          {tabOrder.map(([t, Icon]) => (
            <button
              type="button"
              key={t}
              ref={tab === t ? revealTab : undefined}
              disabled={pending === 'attachment'}
              aria-pressed={tab === t}
              onClick={() => changeTab(t)}
            >
              <Icon aria-hidden className={css.tabIcon} />
              <span>
                {editorTabs[t]}
                {(t === 'box' || t === 'goods') && draft[t].length > 0 && <b>{draft[t].length}</b>}
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className={css.tabBody}>{form}</div>
      <footer ref={footer} className={css.footer}>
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
              loading={pending === 'check'}
              onClick={() => void runAction('check')}
            >
              提交前检查
            </Button>
            <Button
              type={canSubmit ? 'default' : 'primary'}
              disabled={busy}
              loading={pending === 'save'}
              onClick={() => void runAction('save')}
            >
              保存修改
            </Button>
            {canSubmit && (
              <Button
                type="primary"
                disabled={busy}
                loading={pending === 'submit-review'}
                onClick={() => void runAction('submit-review')}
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
