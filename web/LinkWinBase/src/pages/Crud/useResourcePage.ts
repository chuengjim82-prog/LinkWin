import useLanguage from '@shared/i18n/useLanguage'
import { usePageSize } from '@shared/hooks/useListPreferences'
import { usePageTitle } from '@/branding'
import type { ResourcePageProps } from '@/resources/types'

export default function useResourcePage(resource: {
  path: string
  title: string
}): ResourcePageProps {
  const { reference } = useLanguage()
  usePageTitle(reference.page(resource.path)?.manage ?? resource.title)
  const [size, onSizeChange] = usePageSize(resource.path)
  return { size, onSizeChange }
}
