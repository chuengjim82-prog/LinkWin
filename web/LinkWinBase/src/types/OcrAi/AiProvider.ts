export type AiProvider = {
  id: number
  code: string
  zh: string
  en?: string
  ar?: string
  protocol: string
  baseUrl: string
  timeoutSeconds: number
  hasKey: boolean
  isEnabled: boolean
  remark?: string
  rowVer: string
  createTime: string
}
export type ProviderInput = Omit<AiProvider, 'id' | 'hasKey' | 'createTime' | 'rowVer'> & {
  rowVer?: string
  apiKey?: string
}
