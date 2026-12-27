import { api } from '@/api'
import { businessRoot } from '@/api/Common/Paths'
export const supplierPath = businessRoot + '/base/supplier'
export function createShippingSupplier(input: {
  code: string
  countryId: number
  names: Record<string, string>
}) {
  return api<number>(supplierPath, {
    method: 'POST',
    body: JSON.stringify({ ...input, suppTypes: ['Shipping'], sortIndex: 0, isActived: true })
  })
}
export const deleteSupplier = (id: number) =>
  api<void>(supplierPath + '/' + id, { method: 'DELETE' })
