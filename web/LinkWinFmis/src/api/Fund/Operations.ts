import { api } from '@/api'
import type { Entry, Input } from '@/types/Fund/Operations'
export function choices(path: string, signal: AbortSignal) {
  return api<Entry[]>(path + '/choices', { signal })
}
export function post(path: string, requestId: string, data: Input) {
  return api<number>(path, { method: 'POST', body: JSON.stringify({ ...data, requestId }) })
}
export function fundPath(resource: string) {
  return '/fmis/api/fund/' + resource
}
