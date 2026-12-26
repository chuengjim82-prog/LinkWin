import { useState, type ReactNode } from 'react'
import { Empty, Input } from 'antd'
import {
  StarOutlined,
  StarFilled,
  ArrowLeftOutlined,
  ArrowRightOutlined,
  AppstoreOutlined,
  SearchOutlined
} from '@ant-design/icons'
import useLanguage from '../i18n/useLanguage'
import { searchMenus, type MenuTarget } from './MenuTools'
import styles from './MenuDirectory.module.css'

interface Props {
  title: string
  welcome: string
  empty?: ReactNode
  onFavorite?: (item: MenuTarget) => void
  favorites?: MenuTarget[]
  recentItems?: MenuTarget[]
  items: MenuTarget[]
  onNavigate: (item: MenuTarget) => void
}

export default function MenuDirectory({
  title,
  welcome,
  items,
  onNavigate,
  empty,
  onFavorite,
  favorites = [],
  recentItems = []
}: Props) {
  const { ui, rtl } = useLanguage()
  const [query, setQuery] = useState('')
  const matches = searchMenus(
    items.filter((item) => item.path !== '/home'),
    query
  )
  const saved = new Set(favorites.map((item) => item.path))
  const groups = new Map<string, MenuTarget[]>()
  const quick = !query.trim()
    ? [...favorites, ...recentItems.filter((item) => !favorites.includes(item))]
    : []
  if (quick.length) {
    if (favorites.length) groups.set(ui('Menu.Favorites'), favorites)
    if (quick.length > favorites.length)
      groups.set(ui('Menu.Recent'), quick.slice(favorites.length))
  }
  for (const item of matches) {
    if (quick.includes(item)) continue
    const entries = groups.get(item.group)
    if (entries) entries.push(item)
    else groups.set(item.group, [item])
  }
  return (
    <section aria-label={title} className={styles.page}>
      <header className={styles.heading}>
        <div>
          <h1>{welcome}</h1>
          {!empty && <p aria-live="polite">{ui('Menu.Available', { count: matches.length })}</p>}
        </div>
        {!empty && (
          <Input
            className={styles.search ?? ''}
            aria-keyshortcuts="/"
            placeholder={ui('Form.MenuSearch')}
            aria-label={ui('Menu.Filter')}
            prefix={<SearchOutlined aria-hidden />}
            value={query}
            allowClear
            onChange={(event) => setQuery(event.target.value)}
            onPressEnter={(event) => {
              const first = quick[0] ?? matches[0]
              if (first && !event.nativeEvent.isComposing && event.keyCode !== 229)
                onNavigate(first)
            }}
          />
        )}
      </header>
      {Array.from(groups, ([group, entries]) => (
        <section key={group} className={styles.group}>
          <h2>{group || ui('Menu.Shortcuts')}</h2>
          <div className={styles.items}>
            {entries.map((item) => {
              const favorite = saved.has(item.path)
              const action = ui(favorite ? 'Menu.Unpin' : 'Menu.Pin')
              return (
                <div className={styles.entry} key={item.key}>
                  <button
                    className={styles.link}
                    type="button"
                    aria-label={item.label}
                    title={[item.group, item.label].filter(Boolean).join(' / ')}
                    onClick={() => onNavigate(item)}
                  >
                    <span aria-hidden className={styles.icon}>
                      {item.icon || <AppstoreOutlined />}
                    </span>
                    <span>{item.label}</span>
                    {!onFavorite &&
                      (rtl ? (
                        <ArrowLeftOutlined aria-hidden />
                      ) : (
                        <ArrowRightOutlined aria-hidden />
                      ))}
                  </button>
                  {onFavorite && (
                    <button
                      type="button"
                      className={styles.pin}
                      aria-label={action + ' · ' + item.label}
                      aria-pressed={favorite}
                      title={action}
                      onClick={() => onFavorite(item)}
                    >
                      {favorite ? <StarFilled aria-hidden /> : <StarOutlined aria-hidden />}
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </section>
      ))}
      {empty ||
        (!matches.length && (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={query.trim() ? ui('Message.NoMenuMatch') : ui('Menu.Empty')}
          />
        ))}
    </section>
  )
}
