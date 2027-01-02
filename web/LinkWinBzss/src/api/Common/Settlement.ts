import { api } from '@/api'
import type { Side } from '@/types/Common/Settlement'

export function settlement<T>(
  side: Side,
  access: 'view' | 'edit' | 'approve' | 'configure',
  action: string,
  params: object = {},
  signal?: AbortSignal
) {
  const root = side === 'AR' ? '/bzss/api/finsxs/receivable' : '/bzss/api/finscg/payable'
  return api<T>(root + '/' + access, {
    method: 'POST',
    body: JSON.stringify({ ...params, action }),
    signal
  })
}
