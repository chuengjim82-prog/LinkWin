import { apiDelete, apiGet, apiPost, apiPut } from '@/api/Common/Request'
import type { PagedResult } from '@/types/Common/Api'
import type {
  LangItem,
  LangItemQuery,
  LanguageIssue,
  MissingTranslationInput
} from '@/types/Basc/LangItem'

const path = '/basc/lang-item'
type Input = Omit<LangItem, 'id'>

export const langItemApi = {
  saveMissing: (rows: MissingTranslationInput[]) =>
    apiPut<number, MissingTranslationInput[]>(path + '/missing', rows),
  check: (signal: AbortSignal) => apiGet<LanguageIssue[]>(path + '/health', undefined, signal),
  page: (query: LangItemQuery, signal?: AbortSignal) =>
    apiGet<PagedResult<LangItem>, LangItemQuery>(path, query, signal),
  save: (id: number, data: Input) =>
    id ? apiPut<number, Input>(`${path}/${id}`, data) : apiPost<number, Input>(path, data),
  remove: (id: number) => apiDelete<number>(`${path}/${id}`)
}
