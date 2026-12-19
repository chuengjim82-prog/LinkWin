import type { PagedQuery } from './api'

interface Ordered {
  id: number
  sortIndex: number
  remark?: string | null
}

export interface Language extends Ordered {
  langCode: string
  lngNameCn: string
  lngNameNl: string
  isDefault: boolean
  isFromRtl: boolean
  isActived: boolean
}

export type LangAreaType = 1 | 2 | 3

export const areaTypes: { value: LangAreaType; label: string }[] = [
  { value: 1, label: '前端' },
  { value: 2, label: '后台' },
  { value: 3, label: '数据' }
]

export interface LangArea extends Ordered {
  areaType: LangAreaType
  hasTexts?: boolean
  appsId: number
  parentId: number
  areaCode: string
  areaName: string
}

export interface LangText extends Ordered {
  areaId: number
  textCode: string
  textName: string
  defaultVal: string
  translations: Record<number, string | null>
}

export interface LanguageCatalog {
  apps: { id: number; name: string }[]
  languages: Language[]
  areas: LangArea[]
}

export interface TextQuery extends PagedQuery {
  areaId: number
  missingLanguageId?: number
}
