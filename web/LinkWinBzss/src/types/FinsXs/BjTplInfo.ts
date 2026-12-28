import type { ItemValues } from '@/types/Common/BjItem'

export type Template = {
  id: number
  bjCode: string
  bjName: string
  servKindId: number
  servTypeId: number
  servNameId?: number | null
  remark?: string
  isActived: boolean
}
export type TemplateItem = ItemValues & {
  id: number
  xsBjTplId: number
}
export type InfoValues = {
  bjCode: string
  bjName: string
  servKindId?: number
  servTypeId?: number
  servNameId?: number | null
  isActived: boolean
  remark?: string
}
export type Input = Omit<InfoValues, 'remark' | 'statuss'> & { remark: string | null }
