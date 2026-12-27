import { apiGet } from '@/api/Common/Request'
import type { Query, Page } from '@/types/OcrAi/Common'
import type { Recognition } from '@/types/OcrAi/Recognition'

const root = '/docs/api/ocrai/recognition'
export const list = (query: Query, signal: AbortSignal) =>
  apiGet<Page<Recognition>, Query>(root, query, signal)

export const detail = (id: number, signal: AbortSignal) =>
  apiGet<Recognition>(root + '/' + id, undefined, signal)
