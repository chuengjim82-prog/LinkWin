import { useEffect, useRef, useState } from 'react'
import { Button, Dropdown, Tooltip, message, type GetRef } from 'antd'
import { CheckOutlined, DesktopOutlined, MoonOutlined, SunOutlined } from '@ant-design/icons'
import { isThemeMode, setThemeMode, useTheme } from '../store/theme'
import useLanguage from '../i18n/useLanguage'
import styles from './ThemeSwitch.module.css'

const themes = [
  { key: 'system', label: '跟随系统', icon: <DesktopOutlined aria-hidden /> },
  { key: 'light', label: '浅色主题', icon: <SunOutlined aria-hidden /> },
  { key: 'dark', label: '深色主题', icon: <MoonOutlined aria-hidden /> }
] as const

export default function ThemeSwitch({
  compactOnNarrow = false,
  iconOnly = false
}: {
  compactOnNarrow?: boolean
  iconOnly?: boolean
}) {
  const { label, rtl, base, ui } = useLanguage()
  const options = themes.map((theme) => ({ ...theme, label: label(theme.key) }))
  const buttonRef = useRef<GetRef<typeof Button>>(null)
  const focusFrameRef = useRef<number | null>(null)
  const [open, setOpen] = useState(false)
  const { mode } = useTheme()
  const current = options.find((option) => option.key === mode) ?? themes[0]

  useEffect(
    () => () => {
      if (focusFrameRef.current !== null) cancelAnimationFrame(focusFrameRef.current)
    },
    []
  )

  function restoreButtonFocus() {
    // 等本次按键及菜单关闭处理结束再还原焦点，避免 Enter 的默认点击重新打开菜单。
    if (focusFrameRef.current !== null) cancelAnimationFrame(focusFrameRef.current)
    focusFrameRef.current = requestAnimationFrame(() => {
      focusFrameRef.current = null
      buttonRef.current?.focus({ preventScroll: true })
    })
  }

  const tip = `${label('Theme')}${base === 'zh' ? '，当前' : ' · '}${current.label}`
  const control = (
    <Dropdown
      autoFocus
      open={open}
      onOpenChange={setOpen}
      trigger={['click']}
      placement={rtl ? 'bottomLeft' : 'bottomRight'}
      menu={{
        selectable: true,
        selectedKeys: [mode],
        onKeyDown: (event) => {
          if (event.key === 'Escape') restoreButtonFocus()
        },
        items: options.map((option) => ({
          ...option,
          label: (
            <span className={styles.option}>
              {option.label}
              {option.key === mode && <CheckOutlined aria-hidden />}
            </span>
          )
        })),
        onClick: ({ key, domEvent }) => {
          setOpen(false)
          if (isThemeMode(key) && !setThemeMode(key)) {
            message.warning(ui('Message.ThemeSaveFailed'))
          }
          if (domEvent.type === 'keydown') restoreButtonFocus()
        }
      }}
    >
      <Button
        ref={buttonRef}
        type="text"
        icon={current.icon}
        className={(iconOnly ? styles.iconOnly : compactOnNarrow ? styles.compact : '') ?? ''}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={tip}
        title={iconOnly ? undefined : compactOnNarrow ? tip : undefined}
      >
        {!iconOnly && (
          <span className={compactOnNarrow ? styles.label : undefined}>{current.label}</span>
        )}
      </Button>
    </Dropdown>
  )
  return iconOnly ? (
    <Tooltip title={open ? '' : tip} placement="bottom">
      <span className={styles.tooltipWrap}>{control}</span>
    </Tooltip>
  ) : (
    control
  )
}
