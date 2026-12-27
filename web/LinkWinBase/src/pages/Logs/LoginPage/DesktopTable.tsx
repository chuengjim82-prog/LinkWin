import useLanguage from '@shared/i18n/useLanguage'
export function useHeadings() {
  const {
    reference: { text }
  } = useLanguage()
  return [text('Log.loginType'), text('Log.failReason'), text('Log.browserName')] as const
}
