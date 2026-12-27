export type AiUsage = {
  id: number
  appId: number
  recognitionId: number
  attemptNo: number
  attnType: string
  modelName: string
  provider: string
  currency: string
  inputTokens: number | null
  outputTokens: number | null
  totalTokens: number | null
  inputPrice: number | null
  outputPrice: number | null
  totalAmount: number | null
  durationMs: number | null
  isSuccess: boolean | null
  errorCode: string | null
  createTime: string
}
export type UsageSummary = {
  currency: string
  calls: number
  successes: number
  unpriced: number
  tokens: number | null
  amount: number | null
}
