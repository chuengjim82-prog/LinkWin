import type { BjItem3Qty } from '@/types/Common/BjItem'
export type Draft = Partial<BjItem3Qty>
export function invalidRange(t: Draft, index: number, tiers: Draft[]) {
  const previous = tiers[index - 1]?.endQty
  return (
    !t ||
    t.begQty == null ||
    t.endQty == null ||
    !Number.isInteger(t.begQty) ||
    !Number.isInteger(t.endQty) ||
    t.begQty < 0 ||
    t.endQty < t.begQty ||
    t.endQty > 2147483647 ||
    (index > 0 && (previous == null || t.begQty !== previous + 1))
  )
}
