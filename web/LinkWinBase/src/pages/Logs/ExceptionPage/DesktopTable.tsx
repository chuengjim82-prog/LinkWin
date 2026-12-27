import useLanguage from '@shared/i18n/useLanguage'
export function useHeadings() {
  const {
    reference: { text }
  } = useLanguage()
  return [text('Log.exceptionType'), text('Log.ExceptionSummary'), text('Log.requestPath')] as const
}
