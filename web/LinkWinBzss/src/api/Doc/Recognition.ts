import { api, ApiError } from '@/api'
import type { BillSource, BillTask, AppliedFields } from '@/types/Doc/Recognition'
import { isSeaRow } from '@/types/Order/SeaOrder'
const root = '/docs/api/doc/recognition'
export async function latest(source: BillSource, signal: AbortSignal, successful = false) {
  try {
    return await api<BillTask>(
      root +
        '/latest?sourceType=Order&businessId=' +
        source.businessId +
        '&attachmentId=' +
        source.attachmentId +
        (successful ? '&successFileId=' + source.formFileId : ''),
      { signal, cache: 'no-store' }
    )
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return null
    throw e
  }
}
export const profiles = (s: BillSource) =>
  api<{ profileCode: string; zh: string; en?: string; ar?: string }[]>(
    root +
      '/profiles?businessId=' +
      s.businessId +
      '&attachmentId=' +
      s.attachmentId +
      '&formFileId=' +
      s.formFileId,
    { cache: 'no-store' }
  )
export function start(
  source: BillSource,
  requestId: string,
  signal: AbortSignal,
  profileCode?: string
) {
  return api<number>(root, {
    method: 'POST',
    body: JSON.stringify({ ...source, sourceType: 'Order', requestId, profileCode }),
    signal
  })
}
export const read = (id: number, signal: AbortSignal) =>
  api<BillTask>(root + '/' + id, { signal, cache: 'no-store' })
export const applied = (id: number, fields: AppliedFields, previousVersion: string) =>
  api<number>(root + '/' + id + '/apply', {
    method: 'POST',
    body: JSON.stringify({ ...fields, previousVersion })
  })
export function sameSource(task: BillTask, source: BillSource) {
  return (
    task.businessId === source.businessId &&
    task.attachmentId === source.attachmentId &&
    task.formFileId === source.formFileId
  )
}
export function ready(task: BillTask, kind: 'BL' | 'Invoice') {
  if (kind === 'Invoice')
    return (task.statusi === 2 || task.statusi === 4) && isSeaRow(task.result?.Invoice)
  return (
    (task.statusi === 2 || task.statusi === 4) &&
    isSeaRow(task.result?.Bill) &&
    Array.isArray(task.result?.Containers) &&
    task.result.Containers.every(isSeaRow)
  )
}
