interface Fields {
  names: Record<string, string | null>
  sortIndex: number
  remark?: string | null
}
export type Kind = Fields & { kindCode: string; appsId: number }
export type Item = Fields & { itemCode: string; kindId: number }
export type Row = (Kind | Item) & { id: number; displayName?: string }
export type Query = { page: number; size: number; keyword: string; appsId?: number | undefined }
export type Choice = { value: number; label: string }
export type EditTarget = { kind: boolean; row?: Row }
