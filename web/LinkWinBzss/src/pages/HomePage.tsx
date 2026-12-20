import useLanguage from '@shared/i18n/useLanguage'
import styles from './HomePage.module.css'

interface Menu {
  id: number
  menuCode?: string
  menuName: string
  menuUrl: string
  children: Menu[]
}

interface HomeProps {
  name: string
  mark: string
  menus: Menu[]
  onOpen: (path: string) => void
}

function links(menu: Menu): Menu[] {
  if (menu.children.length) return menu.children.flatMap(links)
  return /^\/(?!\/)/.test(menu.menuUrl) && menu.menuUrl !== '/home' ? [menu] : []
}

export default function HomePage({ name, mark, menus, onOpen }: HomeProps) {
  const { menuLabel, t } = useLanguage()
  return (
    <section aria-label={t('Common.Menu', 'home', '首页')} className={styles.page}>
      <header className={styles.banner}>
        <img width="48" height="48" src={mark} alt="" />
        <div>
          <p>{t('Common.Menu', 'AppTitle', '业务系统')}</p>
          <h1>
            {t('Common.Menu', 'Welcome', '欢迎，')}
            {name}
          </h1>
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
                <button type="button" key={item.id} onClick={() => onOpen(item.menuUrl)}>
                  {menuLabel(item)}
                  <span aria-hidden="true">→</span>
                </button>
              ))}
            </section>
          )
        })}
      </div>
    </section>
  )
}
