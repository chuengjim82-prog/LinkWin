export type Recognition = {
  id: number
  appId: number
  sourceType: string
  profileCode?: string
  ocrAction?: string
  profileVersion?: number
  matchType?: string
  matchResult?: string
  businessId: number
  attnType: string
  modelName: string | null
  provider: string | null
  creatorNic: string | null
  statusi: number
  attemptCount: number
  errorCode: string | null
  createTime: string
  invalidatedAt: string | null
  resultJson: string | null
  validationJson: string | null
}
