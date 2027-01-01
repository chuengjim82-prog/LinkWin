import { columns } from '@/components/Jobs/columns'
export function desktopColumns(text: (key: string) => string) {
  return columns(
    'env code result started finished processed succeeded failures message runId worker',
    text
  )
}
