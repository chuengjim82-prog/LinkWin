import styles from '@shared/components/HomePage.module.css'

interface Menu {
  id: number
  menuName: string
  menuUrl: string
  children: Menu[]
}

interface HomeProps {
  system: string
  name: string
  mark: string
  menus: Menu[]
  onOpen: (path: string) => void
}

function links(menu: Menu): Menu[] {
  if (menu.children.length) return menu.children.flatMap(links)
  return /^\/(?!\/)/.test(menu.menuUrl) && menu.menuUrl !== '/home' ? [menu] : []
}

export default function HomePage({ system, name, mark, menus, onOpen }: HomeProps) {
  return (
    <section aria-label="首页" className={styles.page}>
      <header className={styles.banner}>
        <img width="48" height="48" src={mark} alt="" />
        <div>
          <p>{system}</p>
          <h1>欢迎，{name}</h1>
        </div>
      </header>
      <div className={styles.groups}>
        {menus.map((menu) => {
          const items = links(menu)
          if (!items.length) return null
          return (
            <section key={menu.id} className={styles.group}>
              {menu.children.length > 0 && <h2>{menu.menuName}</h2>}
              {items.map((item) => (
                <button type="button" key={item.id} onClick={() => onOpen(item.menuUrl)}>
                  {item.menuName}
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
