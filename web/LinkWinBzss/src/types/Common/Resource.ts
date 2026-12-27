export type FormValues = Record<
  string,
  string | number | number[] | string[] | boolean | null | undefined | Record<string, string | null>
>
export type ResourceRow = FormValues & {
  id: number
  names?: Record<string, string | null>
  remark?: string | null
  sortIndex?: number | null
}
