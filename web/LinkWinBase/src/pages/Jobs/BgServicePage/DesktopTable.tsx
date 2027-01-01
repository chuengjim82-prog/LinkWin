import { columns } from '@/components/Jobs/columns'
export function desktopColumns(text: (key: string) => string) {
  return columns(
    'env name code active running result nextAt seconds batch timeout failures started heartbeat lease lastStart finished message worker runId',
    text
  )
}
