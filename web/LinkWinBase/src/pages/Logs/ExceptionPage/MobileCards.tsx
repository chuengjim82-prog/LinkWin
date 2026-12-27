import type { LogRow } from '@/types/Logs/Log'

export const cardLabel = (r: LogRow) => r.category || r.createTime
