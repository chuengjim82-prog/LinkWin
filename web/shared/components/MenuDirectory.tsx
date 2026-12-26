import { useState, type ReactNode } from 'react'
import { Empty, Input } from 'antd'
import {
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
  items: MenuTarget[]
  onNavigate: (item: MenuTarget) => void
}

export default function MenuDirectory({ title, welcome, items, onNavigate, empty }: Props) {
  const { ui, rtl } = useLanguage()
  const [query, setQuery] = useState('')
  const matches = searchMenus(
    items.filter((item) => item.path !== '/home'),
    query
  )
  const groups = new Map<string, MenuTarget[]>()
  for (const item of matches) {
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
            placeholder={ui('Form.MenuSearch')}
            aria-label={ui('Menu.Filter')}
            prefix={<SearchOutlined aria-hidden />}
            value={query}
            allowClear
            onChange={(event) => setQuery(event.target.value)}
            onPressEnter={(event) => {
              const first = matches[0]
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
            {entries.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-label={item.label}
                onClick={() => onNavigate(item)}
              >
                <span aria-hidden className={styles.icon}>
                  {item.icon || <AppstoreOutlined />}
                </span>
                <span>{item.label}</span>
                {rtl ? <ArrowLeftOutlined aria-hidden /> : <ArrowRightOutlined aria-hidden />}
              </button>
            ))}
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
