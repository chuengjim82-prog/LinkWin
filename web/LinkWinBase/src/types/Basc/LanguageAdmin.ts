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

export interface LangArea extends Ordered {
  areaType: LangAreaType
  hasTexts?: boolean
  appsId: number
  parentId: number
  areaCode: string
  areaName: string
}

export interface LanguageCatalog {
  apps: { id: number; name: string }[]
  languages: Language[]
  areas: LangArea[]
}
