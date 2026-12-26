import { useContext } from 'react'
import MenuDirectory from '@shared/components/MenuDirectory'
import useLanguage from '@shared/i18n/useLanguage'
import { WorkspaceMenu } from '@shared/layouts/useSidebar'

export default function HomePage({ name }: { name: string }) {
  const { t, reference } = useLanguage()
  const menu = useContext(WorkspaceMenu)
  const greeting = t('Common.Menu', 'Welcome', reference.text('Home.Welcome', { name: '' }))
  return (
    <MenuDirectory
      {...menu}
      title={t('Common.Menu', 'home', reference.text('Home.Title'))}
      welcome={greeting + name}
    />
  )
}
