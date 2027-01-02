import { fieldLabel } from '@/i18n/seaFields'
import { seaText } from '@/i18n/seaText'
import EditorDrawer from '@shared/components/EditorDrawer'
import ContinueAdding from '@shared/components/ContinueAdding'
import drawer from '@shared/components/EditorDrawer.module.css'
import useLanguage from '@shared/i18n/useLanguage'
import BrokerAuthSelect from './BrokerAuthSelect'
import CurrencyInput from '@/components/Quote/CurrencyInput'
import { DownOutlined } from '@ant-design/icons'
import { useState, type ChangeEventHandler, type RefObject } from 'react'
import type { InputProps } from 'antd'
import { Button, DatePicker, Form, Input, InputNumber, Select, message } from 'antd'
import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import { formatInstant, wallToUtc } from '@shared/timeZone'
import DataList, { ListActions } from '@shared/components/DataList'
import {
  orderDetails,
  consigneeFields,
  fields,
  option,
  source,
  type Detail,
  type Options,
  type Row,
  type Value
} from './model'
import { checks, documentLimits, init, keys, partyWarning, type Line, type Tab } from './editor'
import css from './Editor.module.css'

const main = {
  box: ['ContainerNo', 'SizeType', 'SealNo', 'Packages', 'GrossWeight', 'Volume'],
  goods: ['GoodsName', 'ContainerId', 'Quantity', 'Price', 'Amount', 'Currency']
}
const numeric =
  'Packages LineNo Quantity Price Amount TtlAmount GrossWeight GWeight NWeight Measurement Volume'.split(
    ' '
  )
const caption = (k: string) =>
  fieldLabel(k) +
  (['GrossWeight', 'NWeight', 'GWeight'].includes(k)
    ? ' (kg)'
    : ['Volume', 'Measurement'].includes(k)
      ? ' (m³)'
      : '')
type LineType = 'box' | 'goods'
function newLine(draft: ReturnType<typeof init>, type: LineType, id: number): Line {
  if (type === 'box') return { id }
  return {
    id,
    Quantity: 1,
    Currency: draft.invoice.Currency || 'SAR',
    LineNo: 1 + draft.goods.reduce((n, r) => Math.max(n, Number(r.LineNo ?? 0)), 0)
  }
}
function lineErrors(
  type: LineType,
  row: Line,
  rows: Line[],
  partial: boolean
): Record<string, string> {
  const errors: Record<string, string> = {}
  if (type === 'goods') {
    if (!partial && !String(row.GoodsName ?? '').trim()) errors.GoodsName = seaText('RequireGoods')
    const currency = String(row.Currency ?? '').trim()
    if ((!partial || currency) && !/^[a-z]{3}$/i.test(currency))
      errors.Currency = seaText('CurrencyLength')
  } else {
    const number = (item: Line) =>
      String(item.ContainerNo ?? '')
        .replace(/\s/g, '')
        .toUpperCase()
    if (!number(row)) {
      if (!partial) errors.ContainerNo = seaText('RequireBox')
    } else if (rows.some((item) => item.id !== row.id && number(item) === number(row)))
      errors.ContainerNo = seaText('DuplicateBox')
  }
  return errors
}

type OrderFields = {
  d?: Detail
  o: Options
  loadingOptions: boolean
  onReloadOptions: () => void
  initial: Tab
  initialLine?: number
  draft: ReturnType<typeof init>
  setDraft: (value: ReturnType<typeof init>) => void
  tab: Tab | 'attachments' | 'costs'
  footer: RefObject<HTMLElement | null>
  busy: boolean
  locked: boolean
  hasBoxes: boolean
  summary: ReturnType<typeof checks>
  mark: () => void
}
dayjs.extend(utc)

type TextFieldProps = Pick<InputProps, 'aria-label' | 'disabled' | 'style'> & {
  field: string
  value: string
  onChange: ChangeEventHandler<HTMLInputElement | HTMLTextAreaElement>
}

function TextField({ field, ...props }: TextFieldProps) {
  if (field === 'Remark') return <Input.TextArea {...props} autoSize={{ minRows: 2, maxRows: 5 }} />
  const input = {
    ...props,
    allowClear: true,
    maxLength: documentLimits[field] ?? 500,
    placeholder: seaText('Input')
  }
  return <Input {...input} />
}

export function useOrderFields({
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
  hasBoxes,
  summary,
  mark
}: OrderFields) {
  const { ui } = useLanguage()
  const [lineDraft, setLineDraft] = useState<Line | undefined>(() => {
    if ((initial !== 'box' && initial !== 'goods') || initialLine === undefined) return
    return initialLine === -1
      ? newLine(draft, initial, -1)
      : draft[initial].find((row) => row.id === initialLine)
  })
  const [keepAdding, setKeepAdding] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [nextId, setNextId] = useState(-1)
  function changedRow(row: Row, k: string, value: Value) {
    const updated: Row = { ...row, [k]: value }
    if ((k === 'ConsigneeId' || k === 'CustomsPortId') && row[k] !== value)
      updated.BrokerAuthCode = null
    if (k === 'ConsigneeId') Object.assign(updated, consigneeFields(o.consignees, value))
    if (tab === 'goods' && ['Quantity', 'Price'].includes(k)) {
      updated.Amount =
        updated.Quantity != null && updated.Price != null
          ? Number((Number(updated.Quantity) * Number(updated.Price)).toFixed(4))
          : null
    }
    return updated
  }
  function update(row: Row, k: string, value: Value) {
    if (k === 'ServTypeId' && value !== draft.create.ServTypeId) {
      const next = orderDetails(o, value, d?.header)
      if (
        (!next.box && (draft.box.length || d?.boxes.length)) ||
        (!next.goods && (draft.goods.length || d?.goods.length))
      ) {
        message.warning(seaText('DetailConflict'))
        return
      }
    }
    mark()
    const updated = changedRow(row, k, value)
    if (k === 'ServTypeId')
      updated.DetailType = o.types.find((r) => r.Id === value)?.DetailType ?? null
    if (tab === 'goods' || tab === 'box') {
      setDraft({
        ...draft,
        [tab]: draft[tab].map((r) => (r.id === row.id ? { ...updated, id: r.id } : r))
      })
    } else setDraft({ ...draft, [tab]: updated })
  }
  function control(row: Row, k: string, onChange?: (value: Value) => void) {
    const v = row[k]
    const set = (value: Value) =>
      onChange ? onChange(value ?? null) : update(row, k, value ?? null)
    const props = {
      'aria-label': caption(k),
      disabled: busy || (tab === 'create' && locked),
      style: { width: '100%' }
    }
    if (k === 'BrokerAuthCode')
      return (
        <BrokerAuthSelect
          {...props}
          consigneeId={Number(row.ConsigneeId)}
          custPortId={Number(row.CustomsPortId)}
          value={typeof v === 'string' ? v : undefined}
          onChange={set}
        />
      )
    if (k === 'Currency')
      return (
        <CurrencyInput
          {...props}
          allowClear
          suffix={<DownOutlined aria-hidden />}
          popupMatchSelectWidth={tab === 'invoice' || onChange ? true : 220}
          value={String(v ?? '')}
          onFocus={(event) => {
            if (tab !== 'invoice' || !footer.current) return
            // 键盘切换焦点时，浏览器可能把币种输入框留在固定操作栏下方。
            if (
              event.target.getBoundingClientRect().bottom >
              footer.current.getBoundingClientRect().top
            )
              event.target.scrollIntoView({ block: 'center', inline: 'nearest' })
          }}
          onChange={(code) => set((code ?? '').trim().toUpperCase())}
        />
      )
    const options: Row[] | undefined =
      k === 'ContainerId' ? draft.box.map((r) => ({ ...r, Id: r.id })) : source(k, o)
    const reloadIfEmpty = ['CustAgentId', 'CarrierId', 'CustomsId', 'ConsigneeId'].includes(k)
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
          placeholder={k === 'ContainerId' ? seaText('AwaitingSplit') : ui('Form.Select')}
          value={
            (k === 'ServTypeId' || k === 'ConsigneeId') && v === 0 ? undefined : (v ?? undefined)
          }
          onChange={set}
          options={options.map((r) => ({
            ...option(r),
            disabled:
              k === 'ServNameId' &&
              (!r.IsSale || !r.IsActived || !String(r.Parts).split(',').includes('HYCG'))
          }))}
        />
      )
    const time = k.endsWith('At') || k.endsWith('Time') || k === 'ETA'
    if (time || k.endsWith('Date'))
      return (
        <DatePicker
          {...props}
          value={
            v ? (time ? dayjs.utc(formatInstant(String(v))) : dayjs(String(v).slice(0, 10))) : null
          }
          showTime={time}
          format={time ? 'YYYY-MM-DD HH:mm' : 'YYYY-MM-DD'}
          onChange={(x) =>
            set(
              x
                ? time
                  ? wallToUtc(x.format('YYYY-MM-DDTHH:mm:ss'))
                  : x.format('YYYY-MM-DD')
                : null
            )
          }
        />
      )
    if (numeric.includes(k) || k.endsWith('Id')) {
      const integer = k.endsWith('Id') || k === 'Packages' || k === 'LineNo'
      return (
        <InputNumber
          {...props}
          min={integer ? 1 : 0}
          controls={false}
          precision={integer ? 0 : undefined}
          value={v == null ? null : Number(v)}
          onChange={set}
        />
      )
    }
    return (
      <TextField
        {...props}
        field={k}
        value={String(v ?? '')}
        onChange={(e) => set(e.target.value)}
      />
    )
  }
  function field(row: Row, k: string) {
    const warning = partyWarning(k, row[k], draft)
    return (
      <Form.Item
        key={k}
        className={k === 'Remark' ? css.wide : undefined}
        label={caption(k)}
        required={fields[tab].includes(k + '*')}
        validateStatus={warning ? 'warning' : undefined}
        help={warning}
      >
        {control(row, k)}
      </Form.Item>
    )
  }
  function openLine(row?: Line) {
    setLineDraft(row)
    setKeepAdding(false)
    setErrors({})
  }
  function lineDrawer(t: LineType, name: string, row: Line) {
    const creating = !draft[t].some((item) => item.id === row.id)
    const formId = 'sea-' + t + '-form'
    function saveLine() {
      const issues = lineErrors(t, row, draft[t], !!d)
      setErrors(issues)
      const invalid = Object.keys(issues)[0]
      if (invalid) {
        document
          .getElementById(formId + '-' + invalid)
          ?.querySelector('input')
          ?.focus()
        return
      }
      const updated = {
        ...draft,
        [t]: creating
          ? [...draft[t], row]
          : draft[t].map((item) => (item.id === row.id ? row : item))
      }
      mark()
      setDraft(updated)
      if (creating) setNextId(row.id - 1)
      if (creating && keepAdding) setLineDraft(newLine(updated, t, row.id - 1))
      else openLine()
    }
    return (
      <EditorDrawer
        mobileDrawer
        title={(creating ? seaText('New') : seaText('Edit')) + name}
        onCancel={() => openLine()}
        formId={formId}
        saving={busy}
        footerStart={
          creating && (
            <ContinueAdding checked={keepAdding} onChange={setKeepAdding} disabled={busy} />
          )
        }
      >
        <Form
          key={row.id}
          id={formId}
          className={drawer.fields}
          layout="horizontal"
          labelAlign="start"
          labelCol={{ flex: '96px' }}
          wrapperCol={{ flex: 'auto' }}
          size="large"
          colon={false}
          onFinish={saveLine}
        >
          {keys(t)
            .filter((k) => hasBoxes || k !== 'ContainerId')
            .map((k) => (
              <Form.Item
                id={formId + '-' + k}
                key={k}
                label={caption(k)}
                required={fields[t].includes(k + '*')}
                validateStatus={errors[k] ? 'error' : undefined}
                help={errors[k]}
              >
                {control(row, k, (value) => {
                  if (errors[k]) setErrors({ ...errors, [k]: '' })
                  setLineDraft({ ...changedRow(row, k, value), id: row.id })
                })}
              </Form.Item>
            ))}
        </Form>
      </EditorDrawer>
    )
  }
  function list(t: 'box' | 'goods') {
    const columns = main[t].filter((k) => hasBoxes || k !== 'ContainerId')
    const rows = draft[t],
      name = t === 'box' ? seaText('Container') : seaText('Goods')
    function add() {
      openLine(
        newLine(
          draft,
          t,
          draft[t].reduce((n, r) => Math.min(n, r.id - 1), nextId)
        )
      )
    }
    function remove(row: Line) {
      if (t === 'box' && draft.goods.some((g) => g.ContainerId === row.id))
        return message.warning(seaText('Reassign'))
      if (
        t === 'box' &&
        (d?.files.some((r) => r.ContainerId === row.id) ||
          d?.costs.some((r) => r.ObjType === 2 && r.ObjectId === row.id && !r.CanDiscard))
      )
        return message.warning(seaText('HasEntries'))
      mark()
      setDraft({ ...draft, [t]: rows.filter((r) => r.id !== row.id) })
    }
    return (
      <div className={css.list}>
        <div className={css.strip}>
          <span>
            {t === 'box' ? summary.boxes : seaText('GoodsSum') + ' ' + (summary.amount || '—')}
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
            {
              key: 'id',
              title: seaText('Sequence'),
              width: 56,
              render: (r) => rows.indexOf(r) + 1
            },
            ...columns.map((k) => ({
              key: k,
              title: caption(k),
              width: ['ContainerNo', 'GoodsName', 'ContainerId'].includes(k) ? 195 : 125,
              render: (r: Line) => control(r, k)
            }))
          ]}
          cardContent={(row, buttons) => (
            <div className={css.card}>
              <div className={css.cardFields}>{columns.map((k) => field(row, k))}</div>
              {buttons}
            </div>
          )}
          actions={(r) => (
            <ListActions
              label={name}
              edit={() => openLine(r)}
              deleteHint={seaText('Remove') + name}
              confirm={{ title: seaText('RemoveLine', { name }), onConfirm: () => void remove(r) }}
            />
          )}
        />
        {lineDraft && lineDrawer(t, name, lineDraft)}
      </div>
    )
  }
  return { openLine, field, list }
}
