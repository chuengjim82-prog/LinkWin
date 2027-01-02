import { api } from '@/api'
import type { DlvRouteInput, DlvRoutePort } from '@/types/Base/DlvRoute'

export const dlvRoutePath = '/bzss/api/base/dlv-route'

export function saveDlvRoute(id: number | undefined, input: DlvRouteInput) {
  const body = JSON.stringify(input)
  return id === undefined
    ? api<number>(dlvRoutePath, { method: 'POST', body })
    : api<void>(dlvRoutePath + '/' + id, { method: 'PUT', body })
}

export function deleteDlvRoute(id: number) {
  return api<void>(dlvRoutePath + '/' + id, { method: 'DELETE' })
}

export function loadRoutePorts(countryId: number, signal: AbortSignal) {
  return api<DlvRoutePort[]>(dlvRoutePath + '/ports?countryId=' + countryId, { signal })
}
