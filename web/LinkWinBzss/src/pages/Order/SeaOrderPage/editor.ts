import { fieldLabel } from '@/i18n/seaFields'
import { seaText } from '@/i18n/seaText'
import dayjs from 'dayjs'
import { resolveCurrency } from '@/components/Quote/currencyCodes'
import { fields, type Detail, type Row } from './model'
import { partyNamesDiffer } from './billReview'

export const tabs = {
  create: 'OrderInfo',
  bill: 'Bill',
  invoice: 'Invoice',
  box: 'Boxes',
  goods: 'Products'
} as const
export type Tab = keyof typeof tabs
export type Line = Row & { id: number }
export type Draft = { create: Row; bill: Row; invoice: Row; box: Line[]; goods: Line[] }
export const documentLimits: Partial<Record<string, number>> = {
  OriginPortName: 100,
  DestPortName: 100,
  ShipperName: 200,
  ExporterName: 200
}

export function partyWarning(key: string, value: Row[string], draft: Draft) {
  const shipper = draft.bill.ShipperName
  const exporter = draft.invoice.ExporterName
  if (key === 'ExporterName' && partyNamesDiffer(value, shipper))
    return seaText('CheckShipper', { name: String(shipper) })
  if (key === 'ShipperName' && partyNamesDiffer(value, exporter))
    return seaText('CheckExporter', { name: String(exporter) })
}

export function init(d?: Detail): Draft {
  return {
    create: d?.header ?? { OrderDate: dayjs().format('YYYY-MM-DD') },
    bill: d?.bill ?? {},
    invoice: d?.invoice ?? {},
    box: (d?.boxes ?? []).map((r) => ({ ...r, id: Number(r.Id) })),
    goods: (d?.goods ?? []).map((r) => ({ ...r, id: Number(r.Id) }))
  }
}

export function keys(tab: Tab) {
  return fields[tab].replaceAll('*', '').split(' ')
}
const blank = (v: unknown) => v == null || (typeof v === 'string' && !v.trim())
function fieldValue(k: string, row: Row) {
  return (k === 'ServTypeId' || k === 'ConsigneeId') && row[k] === 0 ? null : (row[k] ?? null)
}
function values(tab: Tab, row: Row) {
  return Object.fromEntries(
    keys(tab)
      .filter((k) => k !== 'ContainerId')
      .map((k) => [k, fieldValue(k, row)])
  )
}
function emptyDocument(tab: Tab, row: Row) {
  return (
    (tab === 'bill' || tab === 'invoice') && !row.OrderId && keys(tab).every((k) => blank(row[k]))
  )
}
function requiredError(k: string, row: Row, forReview: boolean, draft: Draft) {
  if (!forReview && (k === 'ShipperName' || k === 'ExporterName')) return
  if ((k === 'ServTypeId' || k === 'ConsigneeId') && !(Number(row[k]) > 0))
    return seaText('Select', { name: fieldLabel(k) })
  if (k === 'BrokerAuthCode' && (!(Number(row.CustomsPortId) > 0) || blank(row[k])))
    return seaText('Select', {
      name: fieldLabel(Number(row.CustomsPortId) > 0 ? k : 'CustomsPortId')
    })
  if (blank(row[k])) return seaText('Enter', { name: fieldLabel(k) })
  if (k === 'ExporterName' && partyNamesDiffer(row[k], draft.bill.ShipperName))
    return seaText('PartyMismatch')
}

export async function validate(
  draft: Draft,
  locked: boolean,
  forReview: boolean,
  original?: Detail,
  details = { box: true, goods: true }
) {
  const partial = !forReview && !!original
  const seen = new Set<string>()
  const checkedCurrencies = new Set<string>()
  const previousCurrencies = new Map(original?.goods.map((row) => [Number(row.Id), row.Currency]))
  for (const tab of Object.keys(tabs).filter((key): key is Tab => Object.hasOwn(tabs, key))) {
    if (tab === 'create' && locked) continue
    if ((tab === 'box' || tab === 'goods') && !details[tab]) continue
    const data = draft[tab]
    const rows = Array.isArray(data) ? data : [data]
    if (forReview && (tab === 'box' || tab === 'goods') && !rows.length)
      return { tab, text: seaText('AddFirst', { name: seaText(tabs[tab]) }) }
    for (const [index, row] of rows.entries()) {
      // 保存时允许暂不录入提单和发票，提交时空白页签也要逐项校验。
      if (!forReview && emptyDocument(tab, row)) continue
      const error = (text: string) => ({
        tab,
        text: Array.isArray(data) ? seaText('RowError', { row: index + 1, text }) : text
      })
      for (const f of fields[tab].split(' ')) {
        const k = f.replace('*', '')
        if (partial && blank(fieldValue(k, row))) continue
        if (f.endsWith('*')) {
          const problem = requiredError(k, row, forReview, draft)
          if (problem) return error(problem)
        }
        if (k === 'Currency') {
          const code = String(row[k])
          if (!/^[a-z]{3}$/i.test(code)) return error(seaText('CurrencyLength'))
          // 历史币种可能已停用，只对新增或改动的编码查币种表。
          const previous =
            tab === 'invoice' ? original?.invoice?.Currency : previousCurrencies.get(Number(row.id))
          if (previous !== code && !checkedCurrencies.has(code)) {
            try {
              await resolveCurrency(code)
              checkedCurrencies.add(code)
            } catch (e) {
              return error(e instanceof Error ? e.message : seaText('CurrencyError'))
            }
          }
          if (tab === 'goods' && draft.invoice.Currency && code !== draft.invoice.Currency)
            return error(seaText('CurrencyMismatch'))
        }
        if (k === 'ContainerNo') {
          const no = String(row[k]).replace(/\s/g, '').toUpperCase()
          if (seen.has(no)) return error(seaText('DuplicateBox'))
          seen.add(no)
        }
      }
    }
  }
}
export function payload(
  draft: Draft,
  requestId: string,
  d?: Detail,
  details = { box: true, goods: true }
) {
  function child(tab: 'bill' | 'invoice') {
    const row = draft[tab]
    const original = d?.[tab]
    if (row === original || !keys(tab).some((k) => !blank(row[k]) || !blank(original?.[k])))
      return null
    return values(tab, row)
  }
  function lines(tab: 'goods' | 'box', old: Row[] = []) {
    const originals = new Map(old.map((r) => [r.Id, r]))
    return draft[tab]
      .filter((r) => {
        const before = originals.get(r.id)
        return !before || keys(tab).some((k) => (before[k] ?? null) !== (r[k] ?? null))
      })
      .map((r) => ({
        key: r.id,
        rowVer: r.RowVer,
        boxKey: details.box && tab === 'goods' ? r.ContainerId : null,
        values: values(tab, r)
      }))
  }
  const boxIds = new Set(draft.box.map((r) => r.id)),
    goodsIds = new Set(draft.goods.map((r) => r.id))
  return {
    requestId,
    orderId: d?.header.Id ?? 0,
    rowVer: d?.header.RowVer,
    values: d?.header.Status1i === 30 ? {} : values('create', draft.create),
    bill: child('bill'),
    invoice: child('invoice'),
    boxes: details.box ? lines('box', d?.boxes) : [],
    goods: details.goods ? lines('goods', d?.goods) : [],
    removedBoxes: !details.box
      ? []
      : (d?.boxes
          .filter((r) => !boxIds.has(Number(r.Id)))
          .map((r) => ({ containerId: r.Id, rowVer: r.RowVer })) ?? []),
    removedGoods: !details.goods
      ? []
      : (d?.goods.filter((r) => !goodsIds.has(Number(r.Id))).map((r) => r.Id) ?? [])
  }
}
export function checks(draft: Draft, details: { box: boolean; goods: boolean }) {
  const d = { ...draft, box: details.box ? draft.box : [], goods: details.goods ? draft.goods : [] }
  const notes: string[] = []
  const pending = d.goods.filter((r) => !r.ContainerId).length
  if (details.box && pending) notes.push(seaText('PendingLines', { count: pending }))
  const sum = (k: string) => Number(d.box.reduce((n, r) => n + Number(r[k] ?? 0), 0).toFixed(4))
  for (const k of ['Packages', 'GrossWeight', 'Volume']) {
    if (
      d.box.length &&
      d.bill[k] != null &&
      (d.box.some((r) => r[k] == null) || sum(k) !== Number(d.bill[k]))
    )
      notes.push(seaText('CompareBill', { name: fieldLabel(k) }))
  }
  const totals = new Map<string, number>()
  for (const r of d.goods) {
    const code = String(r.Currency ?? '')
    totals.set(code, (totals.get(code) ?? 0) + Math.round(Number(r.Amount ?? 0) * 10000))
  }
  const amount = [...totals].map(([code, n]) => code + ' ' + n / 10000).join(' / ')
  if (d.goods.some((r) => r.Amount == null)) notes.push(seaText('MissingAmount'))
  else if (d.invoice.TtlAmount != null && d.goods.length) {
    const diff =
      Math.round(Number(d.invoice.TtlAmount) * 10000) -
      (totals.get(String(d.invoice.Currency)) ?? 0)
    if (diff) notes.push(seaText('Difference', { amount: diff / 10000 }))
  }
  return {
    notes,
    amount,
    boxes:
      sum('Packages') +
      ' ' +
      seaText('Pieces') +
      ' · ' +
      sum('GrossWeight') +
      ' kg · ' +
      sum('Volume') +
      ' m³'
  }
}
