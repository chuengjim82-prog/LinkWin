import { api } from '@/api'
import { loadAll } from '@/api/Common/LoadAll'
import type { Template, TemplateItem, Input } from '@/types/FinsXs/BjTplInfo'
export const infoApi = '/bzss/api/finsxs/bj-tpl-info'
export const itemApi = '/bzss/api/finsxs/bj-tpl-item'

export const loadItemsByParent = (id: number) =>
  loadAll<TemplateItem>(itemApi, { xsBjTplId: String(id) })
export const updateParent = (id: number, body: Input) =>
  api<void>(infoApi + '/' + id, { method: 'PUT', body: JSON.stringify(body) })

export const loadParent = (id: number, signal?: AbortSignal) =>
  api<Template>(infoApi + '/' + id, { signal })
export const createParent = (body: Input) =>
  api<number>(infoApi, { method: 'POST', body: JSON.stringify(body) })
export const removeLine = (id: number) => api<void>(itemApi + '/' + id, { method: 'DELETE' })
