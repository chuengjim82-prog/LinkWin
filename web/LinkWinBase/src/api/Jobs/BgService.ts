import { apiGet, apiPost, apiPut } from '@/api/Common/Request'
import type { JobKind, JobRow } from '@/types/Jobs/BgService'
export function list(
  kind: JobKind,
  query: { keyword: string; page: number; size: number },
  signal: AbortSignal
) {
  return apiGet<{ items: JobRow[]; total: number }, typeof query>('/jobs/' + kind, query, signal)
}
export function change(row: JobRow, run: boolean) {
  const { version, active, seconds, batch, timeout } = row
  const settings = { version, active, seconds, batch, timeout }
  const path = '/jobs/bg-service/' + row.id
  return run
    ? apiPost<boolean, typeof settings>(path + '/run', settings)
    : apiPut<boolean, typeof settings>(path, settings)
}
