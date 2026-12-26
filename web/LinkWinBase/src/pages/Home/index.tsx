import { lazy, Suspense, useContext } from 'react'
import MenuDirectory from '@shared/components/MenuDirectory'
import useLanguage from '@shared/i18n/useLanguage'
import { WorkspaceMenu } from '@shared/layouts/useSidebar'
import { useApp } from '@/store/AppContext'
import { usePageTitle } from '@/branding'

const Dashboard = lazy(() => import('./Dashboard'))

export default function Home() {
  const {
    reference: { text }
  } = useLanguage()
  const { user } = useApp()
  const menu = useContext(WorkspaceMenu)
  usePageTitle(text('Home.Title'))
  if (menu.items.some((item) => item.path.startsWith('/logs/'))) {
    return (
      <Suspense fallback={<span role="status">{text('Home.Loading')}</span>}>
        <Dashboard />
      </Suspense>
    )
  }
  return (
    <MenuDirectory
      {...menu}
      title={text('Home.Title')}
      welcome={text('Home.Welcome', { name: user?.nickName || user?.userName || '' })}
    />
  )
}
