import useLanguage from '@shared/i18n/useLanguage'
import type { LangAreaType, Language } from '@/types/Basc/LanguageAdmin'

export default function useLanguageAdmin() {
  const {
    base,
    ui,
    rtl,
    reference: { text }
  } = useLanguage()
  const areaTypes: { value: LangAreaType; label: string }[] = [
    { value: 1, label: text('LangArea.Frontend') },
    { value: 2, label: text('LangArea.Backend') },
    { value: 3, label: text('LangArea.Data') }
  ]
  function languageName(l: Language) {
    return base === 'zh' ? l.lngNameCn : l.lngNameNl || l.langCode
  }
  function applicationName(app: { id: number; name: string }) {
    return app.id === 0 ? text('LangArea.Shared') : app.name
  }
  return { text, ui, rtl, base, areaTypes, languageName, applicationName }
}
