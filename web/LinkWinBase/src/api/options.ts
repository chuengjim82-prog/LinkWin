import { apiGet, apiPost, apiPut, apiDelete } from './request'
import type { PagedResult } from '@/types/api'
import type { Row, Query, Kind, Item } from '@/types/options'

const endpoint = (kind: boolean) => (kind ? '/basc/option-kinds' : '/basc/option-items')

export function loadRows(query: Query, kindId?: number) {
  const params = { ...query, kindId }
  return apiGet<PagedResult<Row>, typeof params>(endpoint(kindId === undefined), params)
}

export async function saveOption(id: number | undefined, data: Kind | Item) {
  const path = endpoint('kindCode' in data)
  if (!id) return apiPost<number, typeof data>(path, data)
  await apiPut<void, typeof data>(path + '/' + id, data)
  return id
}

export function deleteOption(kind: boolean, id: number) {
  return apiDelete<void>(endpoint(kind) + '/' + id)
}
