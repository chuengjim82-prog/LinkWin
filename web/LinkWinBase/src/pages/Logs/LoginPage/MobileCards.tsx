import type { LogRow } from '@/types/Logs/Log'

export const cardLabel = (r: LogRow) => r.userName || r.nickName || r.createTime
