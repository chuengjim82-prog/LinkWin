import { api } from '@/api'
import { loadAll } from '@/api/Common/LoadAll'
import { optionsCache } from '@/api/Common/OptionCache'
import type { Serv6Status, StatusInput, StatusOptions, StatusScope } from '@/types/Base/Serv6Status'

export const statusPath = '/bzss/api/base/serv6-status'

export async function loadServiceStatuses(kindId: number) {
  const filter = { statusLevel: '2', servKindId: String(kindId) }
  const rows = await optionsCache.get(
    statusPath + '?' + new URLSearchParams(filter).toString(),
    2,
    (signal) => loadAll<Serv6Status & { isDeleted?: boolean }>(statusPath, filter, signal)
  )
  return rows.filter(
    (row) =>
      row.statusLevel === 2 &&
      row.isActived &&
      !row.isDeleted &&
      (row.servKindId === 0 || row.servKindId === kindId)
  )
}

export async function loadScopes(signal: AbortSignal): Promise<StatusOptions> {
  const [statuses, kinds, types, items] = await Promise.all([
    loadAll<Serv6Status>(statusPath, {}, signal),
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
