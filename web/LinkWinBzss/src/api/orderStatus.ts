import { api } from '@/api'
import { loadAll } from './loadAll'
import type { StatusInput, StatusOptions, StatusScope } from '@/types/orderStatus'

export const statusPath = '/bzss/api/order/def-status'
export async function loadScopes(signal: AbortSignal): Promise<StatusOptions> {
  const [kinds, types] = await Promise.all([
    loadAll<StatusScope>('/bzss/api/base/serv1-kind', {}, signal),
    loadAll<StatusScope & { servKindId: number }>('/bzss/api/base/serv2-type', {}, signal)
  ])
  return { kinds, types }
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
