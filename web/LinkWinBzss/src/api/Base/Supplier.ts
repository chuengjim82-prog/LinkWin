import { api } from '@/api'
import { businessRoot } from '@/api/Common/Paths'
export const supplierPath = businessRoot + '/base/supplier'
export const deleteSupplier = (id: number) =>
  api<void>(supplierPath + '/' + id, { method: 'DELETE' })
