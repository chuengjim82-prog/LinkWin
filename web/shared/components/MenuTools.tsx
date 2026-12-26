import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode
} from 'react'
import { Button, Dropdown, Empty, Input, Modal, Tooltip, type GetRef, type InputRef } from 'antd'
import {
  ArrowLeftOutlined,
  ArrowRightOutlined,
  CheckOutlined,
  ColumnHeightOutlined,
  HistoryOutlined,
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
  presentation?: 'header' | 'icon'
  items: MenuTarget[]
  recentItems?: MenuTarget[] | undefined
  density: MenuDensity
  onDensityChange: (density: MenuDensity) => void
  onNavigate: (item: MenuTarget) => void
}

export function searchMenus(items: MenuTarget[], query: string) {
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

function MenuSearch({
  items,
  recentItems = [],
  onNavigate,
  presentation
}: Pick<MenuToolsProps, 'items' | 'recentItems' | 'onNavigate' | 'presentation'>) {
  const { ui, rtl } = useLanguage()
  const title = ui('Button.SearchMenu')
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const input = useRef<InputRef>(null)
  const listId = useId()
  const trigger = useRef<GetRef<typeof Button>>(null)
  // 仅桌面顶栏入口启用全局快捷键与悬浮 Tooltip；移动端位于导航抽屉内，避免关闭弹窗还原焦点时弹出滞留气泡并抢占抽屉的 Escape 关闭。
  const showTooltip = presentation === 'header'
  const shortcut = showTooltip
  const shortcutLabel = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘K' : 'Ctrl K'
  const tooltipTitle = shortcut ? `${title} (${shortcutLabel})` : title

  useEffect(() => {
    if (!shortcut || open) return
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat ||
        event.altKey ||
        event.shiftKey ||
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== 'k' ||
        (event.target instanceof Element &&
          event.target.closest(
            'input, textarea, [contenteditable]:not([contenteditable="false"]), [role="dialog"]'
          )) ||
        document
          .querySelector('[role="dialog"][aria-modal="true"]:not([aria-hidden="true"])')
          ?.getClientRects().length
      )
        return
      event.preventDefault()
      trigger.current?.focus({ preventScroll: true })
      trigger.current?.click()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [shortcut, open])

  const selected = useRef<HTMLDivElement>(null)
  const trimmed = query.trim()
  const recent = open && !trimmed ? recentItems : []
  const recentKeySet = new Set(recent.map((item) => item.key))
  const others = open && !trimmed ? items.filter((item) => !recentKeySet.has(item.key)) : []
  const results = open ? (trimmed ? searchMenus(items, query) : [...recent, ...others]) : []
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
      <Tooltip title={showTooltip && !open ? tooltipTitle : ''} placement="bottom">
        <span className={styles.toolItem}>
          <Button
            type="text"
            ref={trigger}
            className={styles.toolButton ?? ''}
            aria-keyshortcuts={shortcut ? 'Control+k Meta+k' : undefined}
            icon={<SearchOutlined aria-hidden />}
            title={showTooltip ? undefined : title}
            aria-label={title}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => {
              setQuery('')
              setIndex(0)
              setOpen(true)
            }}
          />
        </span>
      </Tooltip>
      <Modal
        title={title}
        width={480}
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
          size="middle"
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
          {results.map((item, i) => {
            const showRecentHeading = !trimmed && recent.length > 0 && i === 0
            const showAllHeading = !trimmed && recent.length > 0 && i === recent.length
            const isRecent = !trimmed && i < recent.length
            return (
              <Fragment key={item.key}>
                {showRecentHeading && (
                  <div className={styles.sectionLabel} role="presentation">
                    <HistoryOutlined aria-hidden />
                    <span>{ui('Menu.Recent')}</span>
                  </div>
                )}
                {showAllHeading && (
                  <div className={styles.sectionLabel} role="presentation">
                    <span>{ui('Menu.All')}</span>
                  </div>
                )}
                <div
                  id={listId + '-' + i}
                  ref={active === i ? selected : null}
                  className={styles.result}
                  data-recent={isRecent || undefined}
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
              </Fragment>
            )
          })}
          {!results.length && (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={trimmed ? ui('Message.NoMenuMatch') : ui('Button.Empty')}
            />
          )}
        </div>
      </Modal>
    </>
  )
}

export default function MenuTools({
  items,
  recentItems,
  density,
  onDensityChange,
  onNavigate,
  presentation = 'icon'
}: MenuToolsProps) {
  const { ui, rtl } = useLanguage()
  const densityButton = useRef<GetRef<typeof Button>>(null)
  const [densityOpen, setDensityOpen] = useState(false)
  const choices = [
    { key: 'compact', label: ui('Button.CompactMenu') },
    { key: 'comfortable', label: ui('Button.ComfortableMenu') }
  ] as const
  const current = density === 'compact' ? choices[0] : choices[1]
  const title = ui('Button.MenuDensity') + ' · ' + current.label
  const showTooltip = presentation === 'header'
  return (
    <div className={styles.tools} data-presentation={presentation}>
      <MenuSearch
        items={items}
        recentItems={recentItems}
        onNavigate={onNavigate}
        presentation={presentation}
      />
      <Tooltip title={showTooltip && !densityOpen ? title : ''} placement="bottom">
        <span className={styles.toolItem}>
          <Dropdown
            trigger={['click']}
            open={densityOpen}
            onOpenChange={setDensityOpen}
            placement={rtl ? 'bottomRight' : 'bottomLeft'}
            autoFocus
            menu={{
              selectable: true,
              selectedKeys: [density],
              onKeyDown: (event) => {
                if (event.key === 'Escape') {
                  setDensityOpen(false)
                  densityButton.current?.focus({ preventScroll: true })
                }
              },
              onClick: ({ key, domEvent }) => {
                setDensityOpen(false)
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
              className={styles.toolButton ?? ''}
              icon={<ColumnHeightOutlined aria-hidden />}
              title={showTooltip ? undefined : title}
              aria-label={title}
              aria-haspopup="menu"
              aria-expanded={densityOpen}
            />
          </Dropdown>
        </span>
      </Tooltip>
    </div>
  )
}
