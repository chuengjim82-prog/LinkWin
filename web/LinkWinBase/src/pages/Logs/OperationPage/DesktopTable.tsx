import useLanguage from '@shared/i18n/useLanguage'
export function useHeadings() {
  const {
    reference: { text }
  } = useLanguage()
  return [text('Log.operationType'), text('Log.operationName'), text('Log.moduleName')] as const
}
