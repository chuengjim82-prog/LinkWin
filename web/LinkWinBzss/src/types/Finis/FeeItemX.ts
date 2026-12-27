export type FeeItemXInput = {
  servKindId: number
  servTypeId: number
  servItemId: number
  feeItemId: number
  sortIndex: number
  remark: string | null
}
export type FeeItemX = FeeItemXInput & {
  id: number
  servItemCode: string | null
  servItemIndex: number | null
  servItemNameLtId: number | null
  servItemNames: Record<string, string>
  servItemDisplayName: string
  feeItemDisplayName: string
  feeItemNames: Record<string, string>
  feeUnitDisplayName: string
  feeUnitNames: Record<string, string>
  feeItemIsActived: boolean | null
  isReimb: boolean | null
  isSale: boolean | null
  isBuy: boolean | null
  suppType: string | null
}

import type { FeeItem } from '@/types/Finis/FeeItem'
export type Choice = FeeItem &
  Pick<FeeItemX, 'feeUnitDisplayName' | 'feeUnitNames' | 'isSale' | 'isBuy'> & {
    isActived: boolean
  }
export type BaseService = FeeItem & { isActived: boolean; code: string; servKindId: number }
