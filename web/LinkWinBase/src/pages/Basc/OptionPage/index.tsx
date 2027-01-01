import OptionManager from '@shared/optionManagement'
import * as desktop from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'
import * as api from '@/api/Basc/Option'
import { useLookup } from '@/hooks/useLookup'
import useLanguage from '@shared/i18n/useLanguage'
import { languageApi } from '@/api/Basc/LanguageAdmin'
import { usePageTitle } from '@/branding'

export default function OptionPage() {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  usePageTitle(text('Options.Title'))
  const catalog = useLookup(languageApi.catalog, ui('Message.AppsFailed'))
  const apps = (catalog.data?.apps ?? []).map((a) => ({
    value: a.id,
    label: a.id ? a.name : text('Options.Public')
  }))
  return (
    <OptionManager
      api={api}
      desktop={desktop}
      mobile={MobileCards}
      className={styles.page}
      catalog={{ apps, loading: catalog.loading, failure: catalog.failure }}
    />
  )
}
