export type ParameterForm = {
  appsId: number
  paramCode: string
  paramName: string
  paramValue?: string | null
  paramType?: string | null
  isSysParam: boolean
  sortIndex: number
  remark?: string | null
}
export type ParameterRow = ParameterForm & { id: number }
export type ParameterQuery = { page: number; size: number; keyword: string }
