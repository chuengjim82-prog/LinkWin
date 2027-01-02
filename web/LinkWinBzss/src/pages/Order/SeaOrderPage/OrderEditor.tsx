import { groups } from './documentGroups'
import { seaText } from '@/i18n/seaText'
import EditorDrawer from '@shared/components/EditorDrawer'
import useLanguage from '@shared/i18n/useLanguage'
import BackButton from '@shared/components/BackButton'
import {
  AccountBookOutlined,
  ContainerOutlined,
  FileTextOutlined,
  PaperClipOutlined,
  ProductOutlined,
  WalletOutlined,
  ProfileOutlined
} from '@ant-design/icons'
import { useRef, useState } from 'react'
import { Alert, Button, Form, Modal, Space, Tag, message } from 'antd'
import {
  orderDetails,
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
import useBillWorkflow from './useBillWorkflow'
import EditorCosts from './EditorCosts'
import OrderAttachments from './OrderAttachments'
import css from './Editor.module.css'
import { useOrderFields } from './useOrderFields'

const editorTabs = { ...tabs, attachments: 'Attachments', costs: 'OrderCosts' } as const
type EditorTab = keyof typeof editorTabs
const tabOrder = [
  ['create', ProfileOutlined],
  ['attachments', PaperClipOutlined],
  ['bill', FileTextOutlined],
  ['invoice', AccountBookOutlined],
  ['box', ContainerOutlined],
  ['goods', ProductOutlined],
  ['costs', WalletOutlined]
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

function EditorTabs({
  tab,
  visible,
  disabled,
  changeTab,
  counts
}: {
  tab: EditorTab
  visible: (t: EditorTab) => boolean
  disabled: boolean
  changeTab: (t: EditorTab) => void
  counts: Partial<Record<EditorTab, number>>
}) {
  return (
    <div className={css.tabs} role="group" aria-label={seaText('Documents')}>
      {tabOrder
        .filter(([key]) => visible(key))
        .map(([t, Icon]) => (
          <button
            type="button"
            key={t}
            ref={tab === t ? revealTab : undefined}
            disabled={disabled}
            aria-pressed={tab === t}
            onClick={() => changeTab(t)}
          >
            <Icon aria-hidden className={css.tabIcon} />
            <span>
              {seaText(editorTabs[t])}
              {!!counts[t] && <b>{counts[t]}</b>}
            </span>
          </button>
        ))}
    </div>
  )
}

function hasProductChanged(d: Detail | undefined, create: Row) {
  return (
    !!d && (create.ServNameId !== d.header.ServNameId || create.ServTypeId !== d.header.ServTypeId)
  )
}

function customerName(o: Options, create: Row, d?: Detail) {
  return o.customers.find((r) => r.Id === create.CustomerId)?.NameCn ?? d?.header.CustomerName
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
  const details = orderDetails(o, draft.create.ServTypeId, d?.header)
  const visible = (key: EditorTab) => (key !== 'box' && key !== 'goods') || details[key]
  const [active, setTab] = useState<EditorTab>(initial)
  const tab = visible(active) ? active : 'create'
  const [dirty, setDirty] = useState(false)
  const [pending, setPending] = useState<SaveAction | 'check' | 'reload' | 'attachment'>()
  const [needsReload, setNeedsReload] = useState<'order' | 'costs'>()
  const busy = pending !== undefined || !!needsReload
  const canSubmit = [1, 10].includes(Number(d?.header.Status1i))
  const [requestId, setRequestId] = useState(newRequestId)
  const [error, setError] = useState('')
  const locked = d?.header.Status1i === 30
  const summary = checks(draft, details)
  const customer = customerName(o, draft.create, d)
  const [modal, holder] = Modal.useModal()
  function leave() {
    if (!dirty) return close()
    modal.confirm({
      title: seaText('DiscardQuestion'),
      okText: seaText('Discard'),
      cancelText: seaText('Continue'),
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
    initial: visible(initial) ? initial : 'create',
    initialLine,
    draft,
    setDraft,
    tab,
    footer,
    busy,
    locked,
    hasBoxes: details.box,
    summary,
    mark
  })
  const ai = useBillWorkflow(d, draft, o, busy, onReloadOptions)
  async function reloadSavedOrder(source: 'order' | 'costs' = 'order') {
    setPending('reload')
    try {
      // 同步版本号和新增明细的正式 ID，保留当前页签。
      const latest = await onReloadOrder()
      if (source === 'order') setDraft(init(latest))
      setRequestId(newRequestId())
      setNeedsReload(undefined)
    } catch {
      setNeedsReload(source)
    } finally {
      setPending(undefined)
    }
  }
  async function checkDraft(forReview: boolean, current: typeof draft) {
    if (forReview && d && !hasProductChanged(d, current.create)) {
      const missing = missingRequiredAttachments(d.files, d.header)
      if (missing.length) {
        changeTab('attachments')
        setError(seaText('MissingRequired', { names: missing.join('、') }))
        return false
      }
    }
    const invalid = await validate(current, locked, forReview, d, details)
    if (invalid) {
      changeTab(invalid.tab)
      setError(invalid.text)
      return false
    }
    return true
  }
  async function runAction(action: SaveAction | 'check', current = draft) {
    if (busy || (action === 'submit-review' && !canSubmit)) return
    setPending(action)
    setError('')
    try {
      if (!(await checkDraft(action !== 'save' && canSubmit, current))) return
      if (action === 'check') {
        modal.info({
          title: seaText('Check'),
          content: summary.notes.length
            ? summary.notes.map((n) => <p key={n}>{n}</p>)
            : seaText('NoDifferences'),
          okText: seaText('BackToEdit')
        })
        return
      }
      const id = await post<number>(action, payload(current, requestId, d, details))
      message.success(action === 'submit-review' ? seaText('Submitted') : seaText('Saved'))
      setDirty(false)
      await ai.afterSave()
      saved(id, action)
      if (d && action === 'save') await reloadSavedOrder()
    } catch (e) {
      setError(e instanceof Error ? e.message : seaText('SaveFailed'))
    } finally {
      setPending(undefined)
    }
  }
  function saveRecognition(next: typeof draft, target: 'bill' | 'invoice') {
    setDraft(next)
    mark()
    changeTab(target)
    // React 尚未提交 setDraft，直接保存本次核对合并后的数据。
    void runAction('save', next)
  }
  const productChanged = hasProductChanged(d, draft.create)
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
      {tab === 'costs' ? (
        d && (
          <EditorCosts
            busy={busy}
            d={d}
            o={o}
            productChanged={productChanged}
            onSaved={() => {
              saved(Number(d.header.Id), 'save')
              void reloadSavedOrder('costs')
            }}
          />
        )
      ) : tab === 'attachments' ? (
        d && (
          <OrderAttachments
            order={d}
            productChanged={productChanged}
            busy={busy}
            onBusy={(value) => {
              if (value) setError('')
              setPending(value ? 'attachment' : undefined)
            }}
            onSaved={(file, version) => {
              onAttachmentSaved(file, version)
              ai.uploaded(file)
            }}
            recognition={ai.recognition}
          />
        )
      ) : tab === 'box' || tab === 'goods' ? (
        list(tab)
      ) : (
        <>
          {tab === 'create' && locked && <Alert type="info" title={seaText('ReadOnlyInfo')} />}
          {tab === 'create' &&
            !locked &&
            !loadingOptions &&
            !optionsError &&
            !o.customers.length && <Alert type="warning" title={seaText('SetupCustomer')} />}
          {groups[tab].map(([heading, spec, layout]) => (
            <section
              key={heading}
              className={tab === 'bill' ? `${css.group} ${css.billGroup}` : css.group}
            >
              <h3>{seaText(heading)}</h3>
              <div className={layout ? `${css.grid} ${layout}` : css.grid}>
                {spec.split(' ').map((k) => field(draft[tab], k))}
              </div>
            </section>
          ))}
        </>
      )}
    </Form>
  )
  if (!d) {
    return (
      <EditorDrawer
        title={seaText('NewOrder')}
        width={620}
        mobileDrawer
        saving={busy}
        onCancel={leave}
        error={error}
        submit={
          <Button type="primary" loading={busy} onClick={() => void runAction('save')}>
            {seaText('SaveOrder')}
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
            {fromDetail ? seaText('BackDetails') : seaText('List')}
          </BackButton>
          <Space wrap className={css.orderSummary ?? ''}>
            <strong>{d.header.OrderNo}</strong>
            <Tag
              color={
                statusDef(
                  o,
                  'OrderStatus',
                  Number(d.header.Status1i),
                  d.header.ServTypeId,
                  d.header.Status1Id
                )?.DisColor
              }
            >
              {statusName(
                o,
                'OrderStatus',
                Number(d.header.Status1i),
                d.header.ServTypeId,
                d.header.Status1Id
              )}
            </Tag>
            <span>{customer || seaText('NoCustomer')}</span>
            <span>
              {seaText('Waybill')} {draft.bill.WaybillNo || seaText('NoEntry')}
            </span>
          </Space>
        </div>
        <EditorTabs
          tab={tab}
          visible={visible}
          disabled={pending === 'attachment'}
          changeTab={changeTab}
          counts={{ box: draft.box.length, goods: draft.goods.length, costs: d.costs.length }}
        />
      </div>
      {ai.renderModals(saveRecognition)}
      <div className={css.tabBody}>
        {ai.error && tab === 'attachments' && <Alert showIcon type="warning" title={ai.error} />}
        {form}
      </div>
      <footer ref={footer} className={css.footer}>
        {needsReload && (
          <Alert
            type="warning"
            title={seaText('SavedRefreshError')}
            action={
              <Button
                loading={pending === 'reload'}
                onClick={() => void reloadSavedOrder(needsReload)}
              >
                {seaText('Reload')}
              </Button>
            }
          />
        )}
        {error && <Alert type="error" title={error} closable onClose={() => setError('')} />}
        <div className={css.bar}>
          <Space wrap size={12}>
            <span>
              {seaText('InvoiceTitle')} {draft.invoice.Currency} {draft.invoice.TtlAmount ?? '—'}
            </span>
            {details.goods && (
              <span>
                {seaText('Goods')} {summary.amount || '—'}
              </span>
            )}
            {summary.notes.length > 0 && (
              <Tag color="orange">{seaText('CheckCount', { count: summary.notes.length })}</Tag>
            )}
            {dirty && <small>{seaText('Unsaved')}</small>}
          </Space>
          <div className={css.actions}>
            <Button
              disabled={busy}
              loading={pending === 'check'}
              onClick={() => void runAction('check')}
            >
              {seaText('BeforeSubmit')}
            </Button>
            <Button
              type={canSubmit ? 'default' : 'primary'}
              disabled={busy}
              loading={pending === 'save'}
              onClick={() => void runAction('save')}
            >
              {seaText('SaveChanges')}
            </Button>
            {canSubmit && (
              <Button
                type="primary"
                disabled={busy}
                loading={pending === 'submit-review'}
                onClick={() => void runAction('submit-review')}
              >
                {seaText('Submit')}
              </Button>
            )}
          </div>
        </div>
      </footer>
    </section>
  )
}
