import { api } from '@/api'
import { loadAll } from './loadAll'
import { statusPath } from './orderStatus'
import type { OrderStatus, StatusScope } from '@/types/orderStatus'
import type { ServiceStatusInput } from '@/types/serviceStatus'

const path = '/bzss/api/base/serv4-item-status'
export const viewPath = path + '-view'
export function loadServiceStatuses(signal: AbortSignal) {
  return loadAll<OrderStatus>(statusPath, {}, signal)
}
export function loadServiceTypes(signal: AbortSignal) {
  return loadAll<StatusScope>('/bzss/api/base/serv2-type', {}, signal)
}
export function loadLinked(servItemId: number, signal: AbortSignal) {
  return loadAll<ServiceStatusInput & { id: number }>(
    path,
    { servItemId: String(servItemId) },
    signal
  )
}
export function saveServiceStatus(id: number | undefined, input: ServiceStatusInput) {
  const body = JSON.stringify(input)
  return id === undefined
    ? api<number>(path, { method: 'POST', body })
    : api<void>(path + '/' + id, { method: 'PUT', body })
}
export function deleteServiceStatus(id: number) {
  return api<void>(path + '/' + id, { method: 'DELETE' })
}
