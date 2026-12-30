import { useMemo } from 'react'
import useLanguage from '@shared/i18n/useLanguage'
import { formatText, type Parameters } from '@shared/i18n/common'
import { statusTexts } from '@/i18n/statusTexts'
import type { StatusScope } from '@/types/Base/Serv6Status'

export function useStatusLanguage() {
  const { base, langCode, defaultCode, t, ui } = useLanguage()
  return useMemo(() => {
    const index = base === 'en' ? 1 : base === 'ar' ? 2 : 0
    function text(key: keyof typeof statusTexts, params?: Parameters) {
      const [area, code] = key.split('.')
      return formatText(t('Page.' + area, code ?? key, statusTexts[key][index]), params)
    }
    function name(names: Record<string, string | null> | undefined, fallback: string) {
      return names?.[langCode] || names?.[defaultCode] || names?.zh || fallback
    }
    function scopeName(items: StatusScope[], id: number | null) {
      if (!id) return ui('Form.All')
      const item = items.find((x) => x.id === id)
      return name(item?.names, item?.displayName || item?.code || '#' + id)
    }
    const levels = [
      { value: 1, label: text('Serv6Status.Management') },
      { value: 2, label: text('Serv6Status.Business') }
    ]
    const objects = [
      { value: 1, label: text('Serv6Status.Order') },
      { value: 2, label: text('Serv6Status.Container') }
    ]

    return { ui, text, name, scopeName, levels, objects }
  }, [base, langCode, defaultCode, t, ui])
}
