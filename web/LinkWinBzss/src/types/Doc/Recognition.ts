import type { Row } from '@/types/Order/SeaOrder'

export type BillSource = { businessId: number; attachmentId: number; formFileId: number }
export type BillResult = { Bill?: Row; Containers?: Row[]; Invoice?: Row }
export type BillTask = BillSource & {
  id: number
  statusi: number
  errorCode: string | null
  result: BillResult | null
  validation?: {
    Warnings?: string[]
    Computed?: string[]
    Conflicts?: Record<string, { Reported: number; Calculated: number }>
  } | null
}
export type AppliedFields = {
  invoice?: string[]
  bill: string[]
  containers: { number: string; fields: string[] }[]
}
