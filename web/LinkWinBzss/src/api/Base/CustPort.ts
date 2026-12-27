import { api } from '@/api'
import type { CustPortInput } from '@/types/Base/CustPort'

export const custPortPath = '/bzss/api/base/cust-port'

export function saveCustPort(id: number | undefined, input: CustPortInput) {
  const body = JSON.stringify(input)
  return id === undefined
    ? api<number>(custPortPath, { method: 'POST', body })
    : api<void>(custPortPath + '/' + id, { method: 'PUT', body })
}

export function deleteCustPort(id: number) {
  return api<void>(custPortPath + '/' + id, { method: 'DELETE' })
}
