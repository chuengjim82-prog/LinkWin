import type { AiModel } from '@/types/OcrAi/AiModel'
import { apiGet, apiPost, apiPut } from '@/api/Common/Request'
import type { Query, Page } from '@/types/OcrAi/Common'
import type { Profile, ProfileInput } from '@/types/OcrAi/Profile'

const root = '/docs/api/ocrai/profile'
export const list = (query: Query, signal: AbortSignal) =>
  apiGet<Page<Profile>, Query>(root, query, signal)
export const save = (id: number | undefined, values: ProfileInput) =>
  id
    ? apiPut<number, ProfileInput>(root + '/' + id, values)
    : apiPost<number, ProfileInput>(root, values)
export const options = (signal: AbortSignal) =>
  apiGet<AiModel[]>(root + '/models', undefined, signal)
