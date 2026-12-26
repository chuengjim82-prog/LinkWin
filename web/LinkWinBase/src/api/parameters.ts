import { apiGet, apiPost, apiPut, apiDelete } from './request'
import type { PagedResult } from '@/types/api'

export type ParameterForm = {
  appsId: number
  paramCode: string
  paramName: string
  paramValue?: string | null
  paramType?: string | null
  isSysParam: boolean
  sortIndex: number
  remark?: string | null
}
export type ParameterRow = ParameterForm & { id: number }
export type ParameterQuery = { page: number; size: number; keyword: string }
const path = '/basc/parameters'
export const parameters = {
  list: (query: ParameterQuery, signal?: AbortSignal) =>
    apiGet<PagedResult<ParameterRow>, ParameterQuery>(path, query, signal),
  save: (id: number | undefined, body: ParameterForm) =>
    id
      ? apiPut<void, ParameterForm>(path + '/' + id, body)
      : apiPost<number, ParameterForm>(path, body),
  remove: (id: number) => apiDelete<void>(path + '/' + id)
}
