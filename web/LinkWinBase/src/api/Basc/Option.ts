import { apiGet, apiPost, apiPut, apiDelete } from '@/api/Common/Request'
import type { PagedResult } from '@/types/Common/Api'
import type { Row, Query, Kind, Item } from '@/types/Basc/Option'

const endpoint = (kind: boolean) => (kind ? '/basc/option-kind' : '/basc/option-item')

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
