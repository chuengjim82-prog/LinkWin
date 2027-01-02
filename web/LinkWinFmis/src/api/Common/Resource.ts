import { api } from '@/api'
export function loadResourcePage<T>(path: string, params: URLSearchParams, signal: AbortSignal) {
  return api<{ items: T[]; total: number }>(path + '?' + params.toString(), { signal })
}
