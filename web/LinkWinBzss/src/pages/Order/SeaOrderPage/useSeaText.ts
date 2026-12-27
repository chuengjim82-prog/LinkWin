import useLanguage from '@shared/i18n/useLanguage'
import { actionLabel, fieldLabel } from '@/i18n/seaFields'

export default function useSeaText() {
  const language = useLanguage()
  const { base, t } = language
  function tr(code: string, zh: string, en: string, ar: string) {
    return t('Order.Sea', code, base === 'ar' ? ar : base === 'en' ? en : zh)
  }
  return { ...language, tr, label: fieldLabel, actionLabel }
}
