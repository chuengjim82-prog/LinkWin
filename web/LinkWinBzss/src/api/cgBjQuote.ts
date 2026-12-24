import { api } from '@/api'
import type { ItemValues } from '@/types/bjItems'
import type { PurchaseQuote, PurchaseQuoteItem, QuoteInfoValues } from '@/types/cgBjQuote'
import { saveBjItems } from './bjItems'
import {
  checkItem,
  hasPurchaseItems,
  hasText,
  itemInput,
  remarkInput,
  validId,
  validServiceType
} from './cgBj'

export const infoApi = '/bzss/api/finscg/bj-infos'
export const itemApi = '/bzss/api/finscg/bj-items'

export function hasQuoteItems(id: number, signal: AbortSignal) {
  return hasPurchaseItems(itemApi, 'cgBjInfoId', id, signal)
}

export function canUseTemplate(
  item: Pick<PurchaseQuote, 'id' | 'servKindId' | 'servTypeId'>,
  lockedKind?: number
) {
  return (
    validId(item.id) &&
    validId(item.servKindId) &&
    validServiceType(item.servTypeId) &&
    (lockedKind == null || lockedKind === item.servKindId)
  )
}

// 表单和新选日期使用本地日历日。未编辑的日期保留服务端返回的时间和时区。
function dateBody(value: string, previous?: string) {
  if (previous && previous.length > 10 && value === previous.slice(0, 10)) return previous
  return value.length === 10 ? value + 'T00:00:00' : value
}

function validDate(value: string) {
  if (!hasText(value) || !/^\d{4}-\d{2}-\d{2}(?:T|$)/.test(value)) return false
  const date = new Date(value.slice(0, 10))
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value.slice(0, 10)
}

export function quoteInput(
  values: PurchaseQuote | QuoteInfoValues,
  previous?: Pick<PurchaseQuote, 'quoDate' | 'begDate' | 'endDate' | 'remark'>
) {
  return {
    bjCode: values.bjCode,
    bjName: values.bjName,
    supplierId: values.supplierId,
    cgBjTplId: values.cgBjTplId,
    servKindId: values.servKindId,
    servNameId: values.servNameId,
    servTypeId: values.servTypeId || null,
    settType: values.settType,
    currency: values.currency,
    statusi: values.statusi,
    quoDate: dateBody(values.quoDate, previous?.quoDate),
    begDate: dateBody(values.begDate, previous?.begDate),
    endDate: dateBody(values.endDate, previous?.endDate),
    remark: remarkInput(values.remark, previous?.remark)
  }
}

export function updateQuote(id: number, input: ReturnType<typeof quoteInput>) {
  return api<void>(`${infoApi}/${id}`, { method: 'PUT', body: JSON.stringify(input) })
}

export function canUpdateQuote(row: PurchaseQuote | QuoteInfoValues) {
  return (
    validId(row.supplierId) &&
    validId(row.cgBjTplId) &&
    validId(row.servKindId) &&
    validId(row.servNameId) &&
    validServiceType(row.servTypeId) &&
    Number.isInteger(row.statusi) &&
    hasText(row.bjCode) &&
    hasText(row.bjName) &&
    hasText(row.settType) &&
    hasText(row.currency) &&
    [row.quoDate, row.begDate, row.endDate].every(validDate) &&
    (row.remark == null || typeof row.remark === 'string')
  )
}

export async function saveQuoteRow(
  row: PurchaseQuote,
  original: PurchaseQuote
): Promise<PurchaseQuote> {
  if (!validId(row.id) || !canUpdateQuote(row)) {
    throw new Error('报价单数据不完整，请放弃修改后重新查询')
  }
  const body = quoteInput(row, original)
  await updateQuote(row.id, body)
  return { ...row, servTypeId: body.servTypeId ?? 0, remark: body.remark }
}

export function quoteItemInput(cgBjInfoId: number, line: ItemValues, previous?: ItemValues) {
  return { cgBjInfoId, ...itemInput(line, previous) }
}

export async function saveQuoteItemRow(
  quoteId: number,
  row: PurchaseQuoteItem,
  original: PurchaseQuoteItem
) {
  checkItem(quoteId, row.cgBjInfoId, row)
  const [updated] = await saveBjItems(itemApi, row, [quoteItemInput(quoteId, row, original)])
  return updated
}
