import { api } from '@/api'
import type { FileBinding } from '@/types/File/FormFile'
export type BillConsigneeInput = {
  code: string
  nameEn: string
  nameLc: string
  countryId: number
  address?: string
  custVatNo?: string
}
export const createBillConsignee = (input: BillConsigneeInput) =>
  api<number>('/bzss/api/base/consignee', {
    method: 'POST',
    body: JSON.stringify({ ...input, fromBill: true, isActived: true })
  })
export const bindConsigneeFile = (id: number, body: FileBinding) =>
  api<void>('/bzss/api/base/consignee/files/' + id, { method: 'PUT', body: JSON.stringify(body) })
