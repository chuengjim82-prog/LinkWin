import { apiDelete, apiGet, apiPost, apiPut } from './request'
import type { PagedResult } from '@/types/api'
import type { Language, LanguageCatalog, LangArea, LangText, TextQuery } from '@/types/language'

function writer<T extends { id: number }>(path: string) {
  return {
    save: (id: number, data: Omit<T, 'id'>) =>
      id
        ? apiPut<number, Omit<T, 'id'>>(`${path}/${id}`, data)
        : apiPost<number, Omit<T, 'id'>>(path, data),
    remove: (id: number) => apiDelete<number>(`${path}/${id}`)
  }
}
export const languageApi = {
  catalog: (signal?: AbortSignal) =>
    apiGet<LanguageCatalog>('/basc/language-catalog', undefined, signal),
  texts: (query: TextQuery) => apiGet<PagedResult<LangText>, TextQuery>('/basc/lang-texts', query),
  language: writer<Language>('/basc/languages'),
  area: writer<LangArea>('/basc/lang-areas'),
  text: writer<LangText>('/basc/lang-texts')
}
