import { api } from '@/api'
import { getQuoteText } from '@/i18n/useQuoteText'
import { uniqueRowIds } from '@/api/FinsCg/BjItem'
import { loadAll } from '@/api/Common/LoadAll'
import type {
  Kind,
  Currency,
  Serv2Type,
  Serv3Name,
  TemplateOption,
  QuoteQuery
} from '@/types/Common/Quote'
import type { FeeItem } from '@/types/Finis/FeeItem'
export const loadKinds = (signal?: AbortSignal) =>
  loadAll<Kind>('/bzss/api/base/serv1-kind', undefined, signal)
export const loadCurrencies = (signal?: AbortSignal) =>
  loadAll<Currency>('/base/api/basc/currency', undefined, signal)
export const loadTypes = (signal?: AbortSignal) =>
  loadAll<Serv2Type>('/bzss/api/base/serv2-type', undefined, signal)
export const loadProducts = (signal?: AbortSignal) =>
  loadAll<Serv3Name>('/bzss/api/base/serv3-name', undefined, signal)
export const loadFees = () => loadAll<FeeItem>('/bzss/api/finis/fee-item')
export const loadTemplates = (area: 'finscg' | 'finsxs', signal?: AbortSignal) =>
  loadAll<TemplateOption>('/bzss/api/' + area + '/bj-tpl-info', undefined, signal)

export const loadPurchaseTemplates = (signal?: AbortSignal) => loadTemplates('finscg', signal)
export const loadSalesTemplates = (signal?: AbortSignal) => loadTemplates('finsxs', signal)
export const removeQuote = (infoApi: string, id: number) =>
  api<void>(infoApi + '/' + id, { method: 'DELETE' })
type Page<T> = { items: T[]; total: number }
export async function readPage<Row extends { id: number }>(
  infoApi: string,
  query: QuoteQuery,
  title: string,
  signal?: AbortSignal
) {
  const data = await api<Page<Row>>(`${infoApi}/search`, {
    method: 'POST',
    body: JSON.stringify(query),
    signal
  })
  if (
    !Array.isArray(data?.items) ||
    !uniqueRowIds(data.items) ||
    !Number.isSafeInteger(data.total) ||
    data.total < data.items.length
  ) {
    throw new Error(getQuoteText('InvalidList', { name: title }))
  }
  return { ...data, last: Math.max(1, Math.ceil(data.total / query.size)) }
}
