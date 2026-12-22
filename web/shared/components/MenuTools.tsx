import { useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Button, Dropdown, Empty, Input, Modal, type GetRef, type InputRef } from 'antd'
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  CheckOutlined,
  ColumnHeightOutlined,
  SearchOutlined
} from '@ant-design/icons'
import useLanguage from '../i18n/useLanguage'
import styles from './MenuTools.module.css'

export type MenuDensity = 'compact' | 'comfortable'

export interface MenuTarget {
  key: string
  path: string
  label: string
  group: string
  icon?: ReactNode
}

interface MenuToolsProps {
  items: MenuTarget[]
  density: MenuDensity
  onDensityChange: (density: MenuDensity) => void
  onNavigate: (item: MenuTarget) => void
}

function searchMenus(items: MenuTarget[], query: string) {
  const keyword = query.trim().toLowerCase()
  if (!keyword) return items
  const words = keyword.split(/\s+/)
  const matches = items.filter(({ group, label }) => {
    const text = (group + ' ' + label).toLowerCase()
    return words.every((word) => text.includes(word))
  })
  // 同名的目录和菜单都命中时，直接按回车优先打开名称完全匹配的页面。
  return matches.sort(
    (a, b) => Number(b.label.toLowerCase() === keyword) - Number(a.label.toLowerCase() === keyword)
  )
}

function MenuSearch({ items, onNavigate }: Pick<MenuToolsProps, 'items' | 'onNavigate'>) {
  const { ui, rtl } = useLanguage()
  const title = ui('Button.SearchMenu')
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const input = useRef<InputRef>(null)
  const listId = useId()
  const selected = useRef<HTMLDivElement>(null)
  const results = open ? searchMenus(items, query) : []
  const active = results[index] ? index : 0

  useLayoutEffect(() => {
    if (open) selected.current?.scrollIntoView({ block: 'nearest' })
  }, [open, query, active])

  function choose(item: MenuTarget) {
    setOpen(false)
    onNavigate(item)
  }

  return (
    <>
      <Button
        type="text"
        icon={<SearchOutlined aria-hidden />}
        title={title}
        aria-label={title}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setQuery('')
          setIndex(0)
          setOpen(true)
        }}
      />
      <Modal
        title={title}
        open={open}
        footer={null}
        destroyOnHidden
        afterOpenChange={(visible) => {
          if (visible) input.current?.focus({ preventScroll: true })
        }}
        onCancel={() => setOpen(false)}
      >
        <Input
          ref={input}
          prefix={<SearchOutlined aria-hidden />}
          placeholder={ui('Form.MenuSearch')}
          aria-label={title}
          role="combobox"
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded
          aria-activedescendant={results.length ? listId + '-' + active : undefined}
          allowClear
          value={query}
          onChange={(event) => {
            setQuery(event.target.value)
            setIndex(0)
          }}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing || event.keyCode === 229 || !results.length) return
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault()
              const step = event.key === 'ArrowDown' ? 1 : -1
              setIndex((active + step + results.length) % results.length)
            } else if (event.key === 'Enter') {
              event.preventDefault()
              const item = results[active]
              if (item) choose(item)
            }
          }}
        />
        <div className={styles.results} id={listId} role="listbox" aria-label={title}>
          {results.map((item, i) => (
            <div
              key={item.key}
              id={listId + '-' + i}
              ref={active === i ? selected : null}
              className={styles.result}
              role="option"
              aria-selected={active === i}
              onClick={() => choose(item)}
            >
              {item.icon && (
                <span className={styles.icon} aria-hidden>
                  {item.icon}
                </span>
              )}
              <span className={styles.text}>
                <span>{item.label}</span>
                {item.group && <small>{item.group}</small>}
              </span>
              {active === i &&
                (rtl ? <ArrowLeftOutlined aria-hidden /> : <ArrowRightOutlined aria-hidden />)}
            </div>
          ))}
          {!results.length && (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={query.trim() ? ui('Message.NoMenuMatch') : ui('Button.Empty')}
            />
          )}
        </div>
      </Modal>
    </>
  )
}

export default function MenuTools({ items, density, onDensityChange, onNavigate }: MenuToolsProps) {
  const { ui, rtl } = useLanguage()
  const densityButton = useRef<GetRef<typeof Button>>(null)
  const choices = [
    { key: 'compact', label: ui('Button.CompactMenu') },
    { key: 'comfortable', label: ui('Button.ComfortableMenu') }
  ] as const
  const current = density === 'compact' ? choices[0] : choices[1]
  const title = ui('Button.MenuDensity') + ' · ' + current.label
  return (
    <div className={styles.tools}>
      <MenuSearch items={items} onNavigate={onNavigate} />
      <Dropdown
        trigger={['click']}
        placement={rtl ? 'bottomRight' : 'bottomLeft'}
        autoFocus
        menu={{
          selectable: true,
          selectedKeys: [density],
          onKeyDown: (event) => {
            if (event.key === 'Escape') densityButton.current?.focus({ preventScroll: true })
          },
          onClick: ({ key, domEvent }) => {
            if (domEvent.type === 'keydown') {
              domEvent.preventDefault()
              densityButton.current?.focus({ preventScroll: true })
            }
            if (key === 'compact' || key === 'comfortable') onDensityChange(key)
          },
          items: choices.map(({ key, label }) => ({
            key,
            label: (
              <span className={styles.choice}>
                {label}
                {key === density && <CheckOutlined aria-hidden />}
              </span>
            )
          }))
        }}
      >
        <Button
          ref={densityButton}
          type="text"
          icon={<ColumnHeightOutlined aria-hidden />}
          title={title}
          aria-label={title}
          aria-haspopup="menu"
        />
      </Dropdown>
    </div>
  )
}
