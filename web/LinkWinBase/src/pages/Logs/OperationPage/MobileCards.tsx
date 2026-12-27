import type { LogRow } from '@/types/Logs/Log'

export const cardLabel = (r: LogRow) => r.summary || r.createTime
