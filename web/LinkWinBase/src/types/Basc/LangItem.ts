import type { PagedQuery } from '@/types/Common/Api'

export interface LangItem {
  id: number
  sortIndex: number
  remark?: string | null
  areaId: number
  textCode: string
  textName: string
  defaultVal: string
  translations: Record<number, string | null>
}

export interface LangItemQuery extends PagedQuery {
  areaId: number
  missingLanguageId?: number
}

export interface LanguageIssue {
  kind: 'Invalid' | 'Mismatch' | 'Missing' | 'Repeated' | 'Module' | 'Duplicate' | 'Orphan'
  appsId: number | null
  areaCode: string | null
  itemId: number | null
  textCode: string | null
  original: string | null
  langCode: string | null
  actual: string | null
  suggestion?: string | null
  sourceTable: string | null
  sourceId: number | null
}

export interface MissingTranslationInput {
  itemId: number
  original: string
  languageId: number
  langCode: string
  translation: string
}
