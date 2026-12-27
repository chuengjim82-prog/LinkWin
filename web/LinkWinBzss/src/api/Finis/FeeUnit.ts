import { loadAll } from '@/api/Common/LoadAll'
import type { Unit } from '@/types/Finis/FeeUnit'
export const loadFeeUnits = (signal: AbortSignal) =>
  loadAll<Unit>('/bzss/api/finis/fee-unit', {}, signal)
