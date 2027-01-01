import type { BillTask, AppliedFields } from '@/types/Doc/Recognition'
import type { Draft, Line } from './editor'
import type { Row, Options, Value } from '@/types/Order/SeaOrder'

const billFields = [
  'WaybillNo',
  'Vessel',
  'VoyageNo',
  'OriginPortName',
  'DestPortName',
  'ETA',
  'ShipperName',
  'ConsigneeName',
  'Packages',
  'GrossWeight',
  'Volume'
]
const boxFields = ['SizeType', 'SealNo', 'Packages', 'GrossWeight', 'Volume']
const sums = ['Packages', 'GrossWeight', 'Volume']
export const numberKey = (v: Value | undefined) =>
  String(v ?? '')
    .replace(/\s/g, '')
    .toUpperCase()
function normalize(v: Value | undefined) {
  return String(v ?? '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase()
}
const present = (v: Value | undefined) => v != null && String(v).trim() !== ''
export function partyNamesDiffer(a: Value | undefined, b: Value | undefined) {
  return present(a) && present(b) && normalize(a) !== normalize(b)
}
export function carrierMatches(rows: Row[], name: Value | undefined) {
  const code = normalize(name)
  return code
    ? rows.filter((r) => [r.Code, r.NameCn, r.NameEn, r.NameLc].some((x) => normalize(x) === code))
    : []
}

export function match(rows: Row[], name: Value | undefined) {
  const hits = carrierMatches(rows, name)
  return hits.length === 1 ? Number(hits[0].Id) || null : null
}
export function byEnglishName(rows: Row[], name: Value | undefined) {
  const key = normalize(name)
  return key ? rows.filter((row) => normalize(row.NameEn) === key) : []
}
export function portEvidence(bill: Row) {
  const explicit = String(bill.CustomsPortCode ?? '').trim()
  const name = String(bill.CustomsPortName ?? '').trim()
  const source = name || explicit || String(bill.DestPortName ?? '').trim()
  const code = normalize(explicit || source.split(/[,，]/)[0])
  return { code, source, inferred: !explicit && !name }
}

export function portMatches(ports: Row[], code: string) {
  return code ? ports.filter((p) => normalize(p.Code) === normalize(code)) : []
}

export type Candidate = {
  field: string
  value: Value
  original: Value
  checked: boolean
  raw?: string
}
export type ReviewBox = { number: string; fields: Candidate[]; selected: boolean; warning: boolean }
export type Review = { bill: Candidate[]; boxes: ReviewBox[] }
function candidate(field: string, raw: Value | undefined, before: Row): Candidate {
  const original = before[field] ?? null
  const value = typeof raw === 'string' ? raw.trim() : typeof raw === 'number' ? raw : null
  return { field, original, value, checked: present(value) && !present(original) }
}
export function makeReview(task: BillTask, draft: Draft, o: Options): Review {
  const bill = task.result?.Bill ?? {}
  const rows = task.result?.Containers ?? []
  const warnings = task.validation?.Warnings ?? []
  const fields = billFields
    .filter((k) => present(bill[k]) || task.validation?.Conflicts?.[k])
    .map((k) => candidate(k, bill[k], draft.bill))
  const port = portEvidence(bill)
  if (port.source) {
    const hits = portMatches(o.ports, port.code)
    const item = candidate(
      'CustomsPortId',
      hits.length === 1 ? Number(hits[0].Id) : null,
      draft.bill
    )
    fields.push({ ...item, raw: port.source, checked: item.checked && !port.inferred })
  }
  const matches = byEnglishName(o.consignees, bill.ConsigneeName)
  for (const [field, name, id] of [
    ['CarrierId', bill.CarrierName, match(o.carriers, bill.CarrierName)],
    ['ConsigneeId', bill.ConsigneeName, matches.length === 1 ? Number(matches[0].Id) : null]
  ] as const) {
    if (present(name) || id || field === 'ConsigneeId') {
      fields.push({ ...candidate(field, id, draft.bill), raw: String(name ?? '') })
    }
  }
  for (const item of fields) {
    if (
      warnings.includes('Unverified.' + item.field) ||
      warnings.includes('Mismatch.' + item.field)
    )
      item.checked = false
  }
  const boxes = rows.map((row, i) => {
    const number = numberKey(row.ContainerNo)
    const old = draft.box.find((b) => numberKey(b.ContainerNo) === number)
    const warning =
      warnings.some((w) => w.startsWith('Containers[' + i + '].')) ||
      !number ||
      rows.filter((b) => numberKey(b.ContainerNo) === number).length > 1
    return {
      number,
      warning,
      selected: !warning,
      fields: boxFields.map((k) => candidate(k, row[k], old ?? {}))
    }
  })
  return { bill: fields, boxes }
}
export const valid = (f: Candidate) =>
  present(f.value) &&
  (f.field !== 'ShipperName' || String(f.value).trim().length <= 200) &&
  (!sums.includes(f.field) ||
    (Number.isFinite(Number(f.value)) &&
      Number(f.value) >= 0 &&
      (f.field !== 'Packages' || Number.isInteger(Number(f.value)))))
export function mergeReview(review: Review, draft: Draft) {
  const bill = { ...draft.bill }
  const box = draft.box.slice()
  const fields: AppliedFields = { bill: [], containers: [] }
  function write(target: Row, candidates: Candidate[], applied: string[]) {
    for (const f of candidates) {
      if (!f.checked || !valid(f)) continue
      target[f.field] = sums.includes(f.field) ? Number(f.value) : f.value
      applied.push(f.field)
    }
  }
  write(bill, review.bill, fields.bill)
  if (
    bill.ConsigneeId !== draft.bill.ConsigneeId ||
    bill.CustomsPortId !== draft.bill.CustomsPortId
  )
    bill.BrokerAuthCode = null
  const seen = new Set<string>()
  let next = box.reduce((id, b) => Math.min(id, b.id), 0) - 1
  for (const item of review.boxes) {
    if (!item.selected) continue
    const number = numberKey(item.number)
    if (!number || seen.has(number)) return null
    seen.add(number)
    const i = box.findIndex((b) => numberKey(b.ContainerNo) === number)
    const existing = box[i]
    const row: Line = existing ? { ...existing } : { id: next--, ContainerNo: number }
    const changed: string[] = existing ? [] : ['ContainerNo']
    write(row, item.fields, changed)
    if (changed.length) {
      fields.containers.push({ number, fields: changed })
      if (existing) box[i] = row
      else box.push(row)
    }
  }
  return { draft: { ...draft, bill: fields.bill.length ? bill : draft.bill, box }, fields }
}
