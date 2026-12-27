import { apiGet, apiPost, apiPut, apiDelete } from '@/api/Common/Request'
import type { Query, Page } from '@/types/OcrAi/Common'
import type { AiModelPrice, PriceInput } from '@/types/OcrAi/AiModelPrice'
import type { AiModel } from '@/types/OcrAi/AiModel'
const root = '/docs/api/ocrai/ai-model-price'
export const list = (query: Query, signal: AbortSignal) =>
  apiGet<Page<AiModelPrice>, Query>(root, query, signal)
export const save = (id: number | undefined, values: PriceInput) =>
  id
    ? apiPut<number, PriceInput>(root + '/' + id, values)
    : apiPost<number, PriceInput>(root, values)
export const options = (signal: AbortSignal) =>
  apiGet<AiModel[]>(root + '/models', undefined, signal)
export const remove = (row: AiModelPrice) =>
  apiDelete<number>(root + '/' + row.id + '?version=' + encodeURIComponent(row.rowVer))
