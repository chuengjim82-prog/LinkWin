type Named = { names?: Record<string, string | null> }
export type ServiceItem = Named & {
  servKindId: number
  isActived?: boolean
  id: number
  code: string
  displayName: string
  servKindCode: string
  servKindDisplayName: string
  remark?: string
  creatorNic?: string
  updaterNic?: string
  deleterNic?: string
}
export type Kind = Named & { id: number; code: string; displayName: string; isActived?: boolean }
export type Item = Omit<ServiceItem, 'servKindDisplayName' | 'servKindCode'>
