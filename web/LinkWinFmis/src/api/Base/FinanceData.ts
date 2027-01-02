import { api } from '@/api'
import type { Row } from '@/types/Base/FinanceData'
export function getChoices(path: string, signal: AbortSignal) {
  return api<Row[]>(path + '/choices', { signal })
}
export function saveData(path: string, row: Row | null, data: Partial<Row>) {
  return api<number>(row ? path + '/' + row.id : path, {
    method: row ? 'PUT' : 'POST',
    body: JSON.stringify({ ...data, rowVer: row?.rowVer })
  })
}
export function syncParties(path: string) {
  return api<void>(path + '/sync', { method: 'POST' })
}
