import type { ParameterForm, ParameterRow, ParameterQuery } from '@/types/Basc/Parameter'
import { apiGet, apiPost, apiPut, apiDelete } from '@/api/Common/Request'
import type { PagedResult } from '@/types/Common/Api'

const path = '/basc/parameter'
export const parameters = {
  list: (query: ParameterQuery, signal?: AbortSignal) =>
    apiGet<PagedResult<ParameterRow>, ParameterQuery>(path, query, signal),
  save: (id: number | undefined, body: ParameterForm) =>
    id
      ? apiPut<void, ParameterForm>(path + '/' + id, body)
      : apiPost<number, ParameterForm>(path, body),
  remove: (id: number) => apiDelete<void>(path + '/' + id)
}
