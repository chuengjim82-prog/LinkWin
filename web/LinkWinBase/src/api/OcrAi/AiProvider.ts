import { apiGet, apiPost, apiPut } from '@/api/Common/Request'
import type { Query, Page } from '@/types/OcrAi/Common'
import type { AiProvider, ProviderInput } from '@/types/OcrAi/AiProvider'
const root = '/docs/api/ocrai/ai-provider'
export const list = (query: Query, signal: AbortSignal) =>
  apiGet<Page<AiProvider>, Query>(root, query, signal)
export const save = (id: number | undefined, values: ProviderInput) =>
  id
    ? apiPut<number, ProviderInput>(root + '/' + id, values)
    : apiPost<number, ProviderInput>(root, values)
export const testProvider = (id: number) => apiPost<number, object>(root + '/' + id + '/test', {})
