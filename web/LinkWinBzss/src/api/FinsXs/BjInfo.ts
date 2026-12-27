import { api } from '@/api'
import { loadAll } from '@/api/Common/LoadAll'
import type { Quote, QuoteItem, Input } from '@/types/FinsXs/BjInfo'
export const infoApi = '/bzss/api/finsxs/bj-info'
export const itemApi = '/bzss/api/finsxs/bj-item'

export const loadItemsByParent = (id: number) =>
  loadAll<QuoteItem>(itemApi, { xsBjInfoId: String(id) })
export const updateParent = (id: number, body: Input) =>
  api<void>(infoApi + '/' + id, { method: 'PUT', body: JSON.stringify(body) })

export const loadParent = (id: number, signal?: AbortSignal) =>
  api<Quote>(infoApi + '/' + id, { signal })
export const createParent = (body: Input) =>
  api<number>(infoApi, { method: 'POST', body: JSON.stringify(body) })
export const removeLine = (id: number) => api<void>(itemApi + '/' + id, { method: 'DELETE' })
