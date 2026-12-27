import useLanguage from '@shared/i18n/useLanguage'
export function useHeadings() {
  const {
    reference: { text }
  } = useLanguage()
  return [text('Log.changeType'), text('Log.Table'), text('Log.databaseName')] as const
}
