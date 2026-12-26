import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Breadcrumb, Button, Dropdown, Tooltip } from 'antd'
import {
  DownOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined
} from '@ant-design/icons'
import { sso } from '@/sso'
import LanguageSwitcher from '../components/LanguageSwitcher'
import ThemeSwitch from '../components/ThemeSwitch'
import SystemSwitch from '../components/SystemSwitch'
import useLanguage from '../i18n/useLanguage'
import type useSidebar from './useSidebar'
import styles from './HeaderBar.module.css'

interface AccountProps {
  name: string
  onLogout: () => void
}

function AccountMenu({ name, onLogout }: AccountProps) {
  const { label, rtl } = useLanguage()
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const frame = useRef<number | null>(null)
  useEffect(
    () => () => {
      if (frame.current !== null) cancelAnimationFrame(frame.current)
    },
    []
  )

  return (
    <Dropdown
      autoFocus
      trigger={['click']}
      open={open}
      onOpenChange={setOpen}
      placement={rtl ? 'bottomLeft' : 'bottomRight'}
      menu={{
        items: [
          {
            key: 'logout',
            icon: <LogoutOutlined />,
            label: label('Logout'),
            onClick: () => {
              setOpen(false)
              onLogout()
            }
          }
        ],
        onKeyDown: (event) => {
          if (event.key !== 'Escape') return
          setOpen(false)
          if (frame.current !== null) cancelAnimationFrame(frame.current)
          frame.current = requestAnimationFrame(() => {
            frame.current = null
            trigger.current?.focus({ preventScroll: true })
          })
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        className={styles.userMenu}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label('Account')}
        title={name}
      >
        <span aria-hidden className={styles.avatar}>
          {Array.from(name.trim())[0]?.toUpperCase()}
        </span>
        <bdi className={styles.userName}>{name}</bdi>
        <DownOutlined aria-hidden />
      </button>
    </Dropdown>
  )
}

type HeaderProps = AccountProps &
  ReturnType<typeof useSidebar>['headerProps'] & {
    brand: ReactNode
    trail: string[]
    menuTools?: ReactNode
  }

export default function HeaderBar({
  mobile,
  navigationOpen,
  onOpenNavigation,
  collapsed,
  onToggleCollapsed,
  brand,
  trail,
  menuTools,
  name,
  onLogout
}: HeaderProps) {
  const { label, rtl } = useLanguage()
  const title = label(mobile ? 'Navigation' : collapsed ? 'Expand' : 'Collapse')
  const navButton = (
    <Button
      type="text"
      className={styles.navButton ?? ''}
      icon={
        mobile ? (
          <MenuOutlined />
        ) : collapsed !== rtl ? (
          <MenuUnfoldOutlined />
        ) : (
          <MenuFoldOutlined />
        )
      }
      onClick={mobile ? onOpenNavigation : onToggleCollapsed}
      aria-label={title}
      title={mobile ? title : undefined}
      aria-haspopup={mobile ? 'dialog' : undefined}
      aria-expanded={mobile ? navigationOpen : !collapsed}
    />
  )
  const showDivider = Boolean(!mobile && menuTools && trail.length > 0)
  return (
    <header className={styles.header}>
      <div className={styles.identity}>
        <div className={styles.navGroup}>
          {mobile ? (
            navButton
          ) : (
            <Tooltip title={title} placement="bottom">
              <span className={styles.toolItem}>{navButton}</span>
            </Tooltip>
          )}
          {!mobile && menuTools}
        </div>
        {showDivider && <span aria-hidden className={styles.divider} />}
        <div className={styles.location}>
          {mobile && brand}
          {trail.length > 0 && (
            <Breadcrumb
              className={styles.trail ?? ''}
              items={trail.map((title, i) => ({
                key: i,
                title: <span title={title}>{title}</span>
              }))}
            />
          )}
        </div>
      </div>
      <div className={styles.actions}>
        <SystemSwitch sso={sso} iconOnly />
        <LanguageSwitcher iconOnly />
        <ThemeSwitch iconOnly />
        <AccountMenu name={name} onLogout={onLogout} />
      </div>
    </header>
  )
}
