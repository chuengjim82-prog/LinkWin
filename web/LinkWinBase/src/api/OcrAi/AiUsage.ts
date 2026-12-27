import { apiGet } from '@/api/Common/Request'
import type { Query, Page } from '@/types/OcrAi/Common'
import type { AiUsage, UsageSummary } from '@/types/OcrAi/AiUsage'

const root = '/docs/api/ocrai/ai-usage'
export const list = (query: Query, signal: AbortSignal) =>
  apiGet<Page<AiUsage>, Query>(root, query, signal)

export const summary = (q: Query, signal: AbortSignal) =>
  apiGet<UsageSummary[], Query>(root + '/summary', q, signal)
