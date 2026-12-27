export type Query = {
  page: number
  size: number
  keyword: string
  month?: string
  timeZone?: string
  appId?: number | undefined
  status?: number | undefined
}
export type Page<T> = { items: T[]; total: number }
