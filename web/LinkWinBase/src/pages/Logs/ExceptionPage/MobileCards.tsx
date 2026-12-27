import { formatInstant } from '@shared/timeZone'
import type { LogRow } from '@/types/Logs/Log'

export const cardLabel = (r: LogRow) => r.category || formatInstant(r.createTime)
