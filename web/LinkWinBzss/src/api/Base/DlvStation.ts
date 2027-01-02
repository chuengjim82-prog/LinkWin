import { api } from '@/api'
import type { DlvStationInput, DeliveryOption } from '@/types/Base/DlvStation'

export const dlvStationPath = '/bzss/api/base/dlv-station'

export function saveDlvStation(id: number | undefined, input: DlvStationInput) {
  const body = JSON.stringify(input)
  return id === undefined
    ? api<number>(dlvStationPath, { method: 'POST', body })
    : api<void>(dlvStationPath + '/' + id, { method: 'PUT', body })
}

export function deleteDlvStation(id: number) {
  return api<void>(dlvStationPath + '/' + id, { method: 'DELETE' })
}

export function loadDeliveryRoutes(signal: AbortSignal) {
  return api<DeliveryOption[]>(dlvStationPath + '/routes', { signal })
}

export function loadCityStations(dlvRouteId: number, signal: AbortSignal) {
  return api<DeliveryOption[]>(dlvStationPath + '/stations?dlvRouteId=' + dlvRouteId, { signal })
}
