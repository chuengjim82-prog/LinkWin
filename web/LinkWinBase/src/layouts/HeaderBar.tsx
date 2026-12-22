import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Breadcrumb, Button, Dropdown } from 'antd'
import { sso } from '@/sso'
import {
  LogoutOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  UserOutlined
} from '@ant-design/icons'
import type { BreadcrumbProps, MenuProps } from 'antd'
import { useApp } from '@/store/AppContext'
import LanguageSwitcher from '@shared/components/LanguageSwitcher'
import useLanguage from '@shared/i18n/useLanguage'
import ThemeSwitch from '@/components/ThemeSwitch'
import SystemSwitch from '@shared/components/SystemSwitch'
import styles from '@shared/layouts/HeaderBar.module.css'
import { appEmblem, appName } from '@/branding'

export default function HeaderBar({
  mobile,
  navigationOpen,
  onOpenNavigation,
  collapsed = false,
  onToggleCollapsed,
  menuTools,
  breadcrumb
}: {
  mobile: boolean
  navigationOpen: boolean
  onOpenNavigation: () => void
  collapsed?: boolean
  onToggleCollapsed?: () => void
  menuTools: ReactNode
  breadcrumb?: BreadcrumbProps['items']
}) {
  const { user, logout } = useApp()
  const { label, rtl, t } = useLanguage()
  const [open, setOpen] = useState(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const focusFrameRef = useRef<number | null>(null)
  useEffect(
    () => () => {
      if (focusFrameRef.current !== null) cancelAnimationFrame(focusFrameRef.current)
    },
    []
  )

  function restoreButtonFocus() {
    if (!buttonRef.current) return
    if (focusFrameRef.current !== null) cancelAnimationFrame(focusFrameRef.current)
    focusFrameRef.current = requestAnimationFrame(() => {
      focusFrameRef.current = null
      buttonRef.current?.focus({ preventScroll: true })
    })
  }

  const handleLogout = () => {
    setOpen(false)
    void logout()
  }

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: label('Logout'),
      onClick: handleLogout
    }
  ]

  return (
    <header className={styles.header}>
      <div className={styles.identity}>
        {mobile ? (
          <>
            <Button
              type="text"
              icon={<MenuOutlined />}
              onClick={onOpenNavigation}
              className={styles.menuButton ?? ''}
              aria-label={label('Navigation')}
              aria-haspopup="dialog"
              aria-expanded={navigationOpen}
            />
            <div className={styles.brandBlock}>
              <Link className={styles.brand} to="/home">
                <img src={appEmblem} alt="" />
                <span>{t('Common.Menu', 'AppTitle', appName)}</span>
              </Link>
              {breadcrumb && breadcrumb.length > 0 && (
                <Breadcrumb className={styles.breadcrumb ?? ''} items={breadcrumb} />
              )}
            </div>
          </>
        ) : (
          <>
            <Button
              type="text"
              icon={collapsed !== rtl ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={onToggleCollapsed}
              className={styles.collapseButton ?? ''}
              aria-label={label(collapsed ? 'Expand' : 'Collapse')}
            />
            {menuTools}
            {breadcrumb && breadcrumb.length > 0 && (
              <Breadcrumb className={styles.pageCrumb ?? ''} items={breadcrumb} />
            )}
          </>
        )}
      </div>
      <div className={styles.actions}>
        <LanguageSwitcher />
        <ThemeSwitch compactOnNarrow />
        <SystemSwitch sso={sso} />
        <Dropdown
          autoFocus
          trigger={['click']}
          open={open}
          onOpenChange={setOpen}
          menu={{
            items: userMenuItems,
            onKeyDown: (event) => {
              if (event.key === 'Escape') {
                setOpen(false)
                restoreButtonFocus()
              }
            }
          }}
          placement={rtl ? 'bottomLeft' : 'bottomRight'}
        >
          <button
            ref={buttonRef}
            type="button"
            className={styles.userMenu}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label={label('Account')}
            title={user?.nickName || user?.userName || '用户'}
          >
            <UserOutlined aria-hidden />
            <span className={styles.userName}>{user?.nickName || user?.userName || '用户'}</span>
          </button>
        </Dropdown>
      </div>
    </header>
  )
}
