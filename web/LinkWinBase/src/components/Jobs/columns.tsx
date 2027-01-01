import type { ListColumn } from '@shared/components/DataList'
import { formatInstant, utcInstant } from '@shared/timeZone'
import type { JobRow } from '@/types/Jobs/BgService'
import { Tag } from 'antd'
export function columns(keys: string, text: (key: string) => string): ListColumn<JobRow>[] {
  return keys.split(' ').map((key) => ({
    key,
    title: text(key),
    width: ['runId', 'requestId'].includes(key)
      ? 320
      : ['name', 'message', 'worker'].includes(key)
        ? 230
        : 165,
    render: (row) => {
      const value = row[key]
      if (value == null) return '—'
      if (key === 'result')
        return (
          <Tag color={value === 1 ? 'success' : value === 0 ? 'default' : 'warning'}>
            {text('r' + value)}
          </Tag>
        )
      if (key === 'name' && row.code === 'Order.MasarPoll') return text('masar')
      if (key === 'outcome' || key === 'applied') return text(String(value))
      if (key === 'triggerType') return text(value === 1 ? 'manual' : 'scheduled')
      if (
        ['started', 'lastStart', 'finished', 'heartbeat', 'lease', 'seen', 'nextAt'].includes(key)
      )
        return formatInstant(String(value))
      if (key === 'running' && value && utcInstant(String(row.lease)).getTime() < Date.now())
        return text('expired')
      if (typeof value === 'boolean') return text(value ? 'yes' : 'no')
      return <bdi>{value}</bdi>
    }
  }))
}
