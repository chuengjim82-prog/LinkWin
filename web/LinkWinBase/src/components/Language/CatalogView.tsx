import { useEffect, useState, type ComponentType } from 'react'
import { Alert, Button, Spin } from 'antd'
import { usePageTitle } from '@/branding'
import { languageApi } from '@/api/Basc/LanguageAdmin'
import type { LanguageCatalog } from '@/types/Basc/LanguageAdmin'
import useLanguageAdmin from './useLanguageAdmin'

export default function CatalogView({
  maintenance = false,
  view: View
}: {
  maintenance?: boolean
  view: ComponentType<{ catalog: LanguageCatalog; reload: () => void }>
}) {
  const { ui, text } = useLanguageAdmin()
  usePageTitle(maintenance ? text('LangItem.Title') : text('Language.Title'))
  const [catalog, setCatalog] = useState<LanguageCatalog>()
  const [revision, setRevision] = useState(0)
  const [failed, setFailed] = useState(false)
  const reload = () => setRevision((n) => n + 1)
  useEffect(() => {
    let active = true
    languageApi
      .catalog()
      .then((data) => {
        if (active) {
          setCatalog(data)
          setFailed(false)
        }
      })
      .catch(() => {
        if (active) setFailed(true)
      })
    return () => {
      active = false
    }
  }, [revision])
  if (failed)
    return (
      <Alert
        type="error"
        title={text('Language.LoadFailed')}
        action={<Button onClick={reload}>{ui('Button.TryAgain')}</Button>}
      />
    )
  if (!catalog) return <Spin />

  return <View catalog={catalog} reload={reload} />
}
