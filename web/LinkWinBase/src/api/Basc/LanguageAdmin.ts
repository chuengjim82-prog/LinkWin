import { apiDelete, apiGet, apiPost, apiPut } from '@/api/Common/Request'
import type { Language, LanguageCatalog, LangArea } from '@/types/Basc/LanguageAdmin'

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
  catalog: (signal?: AbortSignal) => apiGet<LanguageCatalog>('/basc/language', undefined, signal),
  language: writer<Language>('/basc/language'),
  area: writer<LangArea>('/basc/lang-area')
}
