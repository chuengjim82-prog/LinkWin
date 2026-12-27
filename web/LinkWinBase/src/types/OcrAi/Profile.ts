export type ProfileInput = {
  ocrAction: string
  profileCode: string
  actionCode?: string
  modelCode: string
  zh: string
  en?: string
  ar?: string
  priority: number
  isDefault: boolean
  isActive: boolean
  ocrPrompt: string
  ocrCheckRule: string
  matchRule: string
  remark?: string
  rowVer?: string
}
export type Profile = ProfileInput & {
  id: number
  pendingReview?: boolean
  nameLtId: number
  version: number
  rowVer: string
}
