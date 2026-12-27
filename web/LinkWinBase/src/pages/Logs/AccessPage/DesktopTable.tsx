import useLanguage from '@shared/i18n/useLanguage'
export function useHeadings() {
  const {
    reference: { text }
  } = useLanguage()
  return [text('Log.requestMethod'), text('Log.requestPath'), text('Log.serviceName')] as const
}
