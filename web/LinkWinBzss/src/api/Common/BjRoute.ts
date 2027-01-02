import { api } from '@/api'
import type { DeliveryOption } from '@/types/Base/DlvStation'

export type RouteOption = { route: DeliveryOption; stations: DeliveryOption[] }
export function loadRouteOptions(itemApi: string, signal: AbortSignal) {
  return api<RouteOption[]>(itemApi + '/route-options', { signal })
}
