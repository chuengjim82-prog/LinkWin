export type ServiceStatusInput = {
  servItemId: number
  defStatusId: number
  remark: string | null
}
export type ServiceStatus = ServiceStatusInput & {
  id: number
  servKindId: number
  defStatusDisplayName: string
  defStatusNames: Record<string, string>
  defStatusIndex: number | null
  statuss: string | null
  statusi: number | null
  objectType: number | null
  servTypeId: number | null
  isActived: boolean | null
  isFinished: boolean | null
  isVisibled: boolean | null
  disColor: string | null
}
