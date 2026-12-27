import type { LogRow } from '@/api/logs'
export const cardLabel = (r: LogRow) => r.summary || r.createTime
