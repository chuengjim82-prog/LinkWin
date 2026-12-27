export type AiModelPrice = {
  id: number
  modelId: number
  provider: string
  modelName: string
  currency: string
  maxInputTokens: number
  inputPrice: number
  outputPrice: number
  rowVer: string
}
export type PriceInput = Pick<
  AiModelPrice,
  'modelId' | 'maxInputTokens' | 'inputPrice' | 'outputPrice'
> & { rowVer?: string }
