import useLanguage from '@shared/i18n/useLanguage'
import { lazy, Suspense } from 'react'
import { useApp } from '@/store/AppContext'
import { useNavigate } from 'react-router-dom'
import { appEmblem, usePageTitle } from '@/branding'
import type { MenuNode } from '@/types/auth'
import styles from './index.module.css'

const Dashboard = lazy(() => import('./Dashboard'))

function links(menu: MenuNode): MenuNode[] {
  if (menu.children.length) return menu.children.flatMap(links)
  return /^\/(?!\/)/.test(menu.menuUrl) && menu.menuUrl !== '/home' ? [menu] : []
}

export default function Home() {
  const {
    menuLabel,
    rtl,
    reference: { text }
  } = useLanguage()
  const { user, menus } = useApp()
  const navigate = useNavigate()
  usePageTitle(text('Home.Title'))
  if (menus.flatMap(links).some((item) => item.menuUrl.startsWith('/logs/'))) {
    return (
      <Suspense fallback={<span role="status">{text('Home.Loading')}</span>}>
        <Dashboard />
      </Suspense>
    )
  }
  return (
    <section aria-label={text('Home.Title')} className={styles.page}>
      <header className={styles.banner}>
        <img width="48" height="48" src={appEmblem} alt="" />
        <div>
          <p>{text('Home.App')}</p>
          <h1>{text('Home.Welcome', { name: user?.nickName || user?.userName || '' })}</h1>
        </div>
      </header>
      <div className={styles.groups}>
        {menus.map((menu) => {
          const items = links(menu)
          if (!items.length) return null
          return (
            <section key={menu.id} className={styles.group}>
              {menu.children.length > 0 && <h2>{menuLabel(menu)}</h2>}
              {items.map((item) => (
                <button type="button" key={item.id} onClick={() => void navigate(item.menuUrl)}>
                  {menuLabel(item)}
                  <span aria-hidden="true">{rtl ? '←' : '→'}</span>
                </button>
              ))}
            </section>
          )
        })}
      </div>
    </section>
  )
}
