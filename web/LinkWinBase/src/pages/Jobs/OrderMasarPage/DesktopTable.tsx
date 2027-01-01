import { columns } from '@/components/Jobs/columns'
export function desktopColumns(text: (key: string) => string) {
  return columns(
    'env started orderId bill outcome applied seen triggerType userId duration httpStatus runId requestId',
    text
  )
}
