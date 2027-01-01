import type { ResourceRow } from '@/types/Common/Resource'
export type Names = Record<string, string | null>
export type Serv1Kind = {
  sortIndex: number
  id: number
  code: string
  names: Names
  displayName: string
  remark?: string | null
  creatorNic?: string
  updaterNic?: string
  deleterNic?: string
}
export type CatalogRow = {
  id: number
  servKindId: number
  detailType?: number
  code: string
  names: Names
  displayName: string
} & ResourceRow
export type Page<T> = { items: T[]; total: number }
export type Query = { keyword: string; page: number; size: number }

export type Part = {
  servItemNames?: Names
  id: number
  servNameId: number
  servItemId: number
  servItemDisplayName: string
  sortIndex: number | null
  isActived: boolean
} & ResourceRow
