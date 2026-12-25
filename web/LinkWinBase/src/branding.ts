import { createContext, useContext } from 'react'
import useLanguage from '@shared/i18n/useLanguage'
import useDocumentTitle from '@shared/i18n/useDocumentTitle'
import emblem from '@/assets/lw-mark.svg'

export const appName = '管理工作台'
export const appEmblem = emblem

export const MenuCodeContext = createContext<string | undefined>(undefined)

export function usePageTitle(fallback: string) {
  const code = useContext(MenuCodeContext)
  const {
    t,
    reference: { text }
  } = useLanguage()
  const title = code ? t('Common.Menu', code, fallback) : fallback
  useDocumentTitle(title, t('Common.Menu', 'AppTitle', text('Home.App')))
  return title
}
