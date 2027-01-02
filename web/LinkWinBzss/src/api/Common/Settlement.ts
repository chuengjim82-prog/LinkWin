import { api, ApiError } from '@/api'
import type { Page, Side } from '@/types/Common/Settlement'

// 只重试只读列表，不能重放保存、提交和审批命令。
export async function settlementList(side: Side, query: object, signal: AbortSignal) {
  const delays = [800, 2000]
  for (let attempt = 0; ; attempt++) {
    signal.throwIfAborted()
    try {
      return await settlement<Page>(side, 'view', 'list', query, signal)
    } catch (error) {
      const temporary =
        error instanceof TypeError ||
        (error instanceof ApiError && [502, 503, 504].includes(error.status))
      if (signal.aborted || !temporary || attempt >= delays.length) throw error
      await new Promise<void>((resolve) => {
        const finish = () => {
          clearTimeout(timer)
          signal.removeEventListener('abort', finish)
          resolve()
        }
        const timer = setTimeout(finish, delays[attempt])
        signal.addEventListener('abort', finish)
      })
    }
  }
}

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
