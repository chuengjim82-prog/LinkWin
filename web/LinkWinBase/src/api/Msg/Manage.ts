import { apiGet, apiPost } from '@/api/Common/Request'
import type { Choice, Target, Page, Query, Sent, Receiver, Draft } from '@/types/Msg/Manage'
const root = '/msg/manage'
export const history = (query: Query, signal: AbortSignal) =>
  apiGet<Page<Sent>, Query>(root, query, signal)
export const apps = (signal: AbortSignal) => apiGet<Choice[]>(root + '/apps', undefined, signal)
export function receivers(id: number, page: number, signal: AbortSignal) {
  const query = { page, size: 10 }
  return apiGet<Page<Receiver>, typeof query>(root + '/' + id + '/receivers', query, signal)
}
export function targets(kind: Target, appsId: number, keyword: string, signal: AbortSignal) {
  const query = { kind, appsId, keyword }
  return apiGet<Choice[], typeof query>(root + '/targets', query, signal)
}
export function send(input: Draft, uniqueKey: string) {
  const data = {
    ...input,
    msgCode: input.msgTypei === 5 ? 'Manual.Announcement' : 'Manual.Notification',
    uniqueKey
  }
  return apiPost<number, typeof data>('/msg/message/send', data)
}
