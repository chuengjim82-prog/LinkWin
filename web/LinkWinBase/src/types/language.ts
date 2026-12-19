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

export interface LangArea extends Ordered {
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
