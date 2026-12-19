import { apiGet, apiPost, apiPut, apiDelete } from './request'
import type { PagedResult } from '@/types/api'
type Fields = { names: Record<string, string>; sortIndex: number; remark?: string | null }
export type Kind = Fields & { kindCode: string; appsId: number }
export type Item = Fields & { itemCode: string; kindId: number }
export type Row = (Kind | Item) & { id: number; displayName: string }
const endpoint = (kind: boolean) => (kind ? '/basc/option-kinds' : '/basc/option-items')
export const initial = { page: 1, size: 20, keyword: '' }

export type Query = typeof initial
// 类别选择器需要全部类别，右栏项目只请求当前页。
export async function loadRows(kindId: number, query: Query) {
  if (kindId) {
    const params = { ...query, kindId }
    return apiGet<PagedResult<Row>, typeof params>(endpoint(false), params)
  }
  const items: Row[] = []
  for (let page = 1; ; page++) {
    const params = { page, size: 200 }
    const result = await apiGet<PagedResult<Row>, typeof params>(endpoint(true), params)
    items.push(...result.items)
    if (items.length >= result.total) return { items, total: items.length }
    if (!result.items.length) throw new Error('数据不完整')
  }
}

export function saveOption(id: number | undefined, data: Kind | Item) {
  const path = endpoint('kindCode' in data)
  return id
    ? apiPut<void, typeof data>(path + '/' + id, data)
    : apiPost<number, typeof data>(path, data)
}
export function deleteOption(kind: boolean, id: number) {
  return apiDelete<void>(endpoint(kind) + '/' + id)
}
