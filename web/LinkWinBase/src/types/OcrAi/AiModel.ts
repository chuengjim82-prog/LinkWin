export type AiModel = {
  id: number
  code: string
  provider: string
  providerId: number
  providerEnabled: boolean
  zh: string
  en?: string
  ar?: string
  temperature: number
  maxTokens: number
  disableThinking: boolean
  extraParams?: string
  modelName: string
  currency: string
  isEnabled: boolean
  rowVer: string
  createTime: string
}
export type ModelInput = Omit<
  AiModel,
  'id' | 'createTime' | 'rowVer' | 'provider' | 'providerEnabled'
> & { rowVer?: string }
