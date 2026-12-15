import { useApp } from '@/store/AppContext'
import { useNavigate } from 'react-router-dom'
import { appEmblem, appName, usePageTitle } from '@/branding'
import HomePage from '@shared/components/HomePage'

export default function Home() {
  const { user, menus } = useApp()
  const navigate = useNavigate()
  usePageTitle('首页')
  return (
    <HomePage
      system={appName}
      name={user?.nickName || user?.userName || ''}
      mark={appEmblem}
      menus={menus}
      onOpen={navigate}
    />
  )
}
