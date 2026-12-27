import { api } from '@/api'
import { loadAll } from '@/api/Common/LoadAll'
import type { OrderStatus, StatusInput, StatusOptions, StatusScope } from '@/types/Base/Serv5Status'

export const statusPath = '/bzss/api/base/serv5-status'
export async function loadScopes(signal: AbortSignal): Promise<StatusOptions> {
  const [statuses, kinds, types, items] = await Promise.all([
    loadAll<OrderStatus>(statusPath, {}, signal),
    loadAll<StatusScope>('/bzss/api/base/serv1-kind', {}, signal),
    loadAll<StatusScope & { servKindId: number }>('/bzss/api/base/serv2-type', {}, signal),
    loadAll<StatusScope & { servKindId: number }>('/bzss/api/base/serv4-item', {}, signal)
  ])
  return { statuses, kinds, types, items }
}
export function saveStatus(id: number | undefined, input: StatusInput) {
  const body = JSON.stringify(input)
  return id === undefined
    ? api<number>(statusPath, { method: 'POST', body })
    : api<void>(statusPath + '/' + id, { method: 'PUT', body })
}
export function deleteStatus(id: number) {
  return api<void>(statusPath + '/' + id, { method: 'DELETE' })
}
