import { apiGet, apiPost, apiPut } from '@/api/Common/Request'
import type { Query, Page } from '@/types/OcrAi/Common'
import type { AiProvider } from '@/types/OcrAi/AiProvider'
import type { AiModel, ModelInput } from '@/types/OcrAi/AiModel'

const root = '/docs/api/ocrai/ai-model'
export const list = (query: Query, signal: AbortSignal) =>
  apiGet<Page<AiModel>, Query>(root, query, signal)
export const save = (id: number | undefined, values: ModelInput) =>
  id
    ? apiPut<number, ModelInput>(root + '/' + id, values)
    : apiPost<number, ModelInput>(root, values)
export const options = (signal: AbortSignal) =>
  apiGet<AiProvider[]>(root + '/providers', undefined, signal)
