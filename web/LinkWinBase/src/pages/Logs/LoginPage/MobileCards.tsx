import type { LogRow } from '@/api/logs'
export const cardLabel = (r: LogRow) => r.userName || r.nickName || r.createTime
