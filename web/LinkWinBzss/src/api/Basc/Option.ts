import type { OptionItem, SupplierType } from '@/types/Basc/Option'
import { loadAll } from '@/api/Common/LoadAll'
import type { FeeItem } from '@/types/Finis/FeeItem'
export const loadPayTypes = (signal: AbortSignal) =>
  loadAll<FeeItem & { itemCode: string }>('/base/api/basc/option/PayFeeType', {}, signal)

export const loadPortTypes = (signal: AbortSignal) =>
  loadAll<OptionItem>('/base/api/basc/option/PortType', {}, signal)

const codeLimit = 50
export class SupplierListChanged extends Error {}
export async function loadSupplierTypeItems(signal: AbortSignal) {
  signal.throwIfAborted()
  const items = await loadAll<SupplierType>('/base/api/basc/option/SuppType', undefined, signal)
  if (new Set(items.map((item) => item.id)).size !== items.length) throw new SupplierListChanged()
  const codes = new Set<string>()
  return items.filter((item) => {
    const code = item.itemCode?.trim()
    if (!code || code.length > codeLimit || codes.has(code)) return false
    codes.add(code)
    return true
  })
}

export const loadPricingOptions = (kind: 'RecMethod' | 'PriceMode') =>
  loadAll<OptionItem>('/base/api/basc/option/' + kind)

export const loadOrderDetailTypes = (signal: AbortSignal) =>
  loadAll<OptionItem>('/base/api/basc/option/OrderDetailType', {}, signal)

export const loadOrderCostOptions = (kind: 'OrderObjType' | 'OrderCostStatus' | 'PayFeeType') =>
  loadAll<OptionItem>('/base/api/basc/option/' + kind)
