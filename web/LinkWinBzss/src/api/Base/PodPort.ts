import { api } from '@/api'
import type { PodPortInput } from '@/types/Base/PodPort'

export const podPortPath = '/bzss/api/base/pod-port'

export function savePodPort(id: number | undefined, input: PodPortInput) {
  const body = JSON.stringify(input)
  return id === undefined
    ? api<number>(podPortPath, { method: 'POST', body })
    : api<void>(podPortPath + '/' + id, { method: 'PUT', body })
}

export function deletePodPort(id: number) {
  return api<void>(podPortPath + '/' + id, { method: 'DELETE' })
}
