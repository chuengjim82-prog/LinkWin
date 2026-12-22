import { useContext, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Breadcrumb, Button, Dropdown, message } from 'antd'
import { sso } from '@/sso'
import {
  LogoutOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  UserOutlined
} from '@ant-design/icons'
import type { BreadcrumbProps, MenuProps } from 'antd'
import LanguageSwitcher from '@shared/components/LanguageSwitcher'
import useLanguage from '@shared/i18n/useLanguage'
import ThemeSwitch from '@/components/ThemeSwitch'
import SystemSwitch from '@shared/components/SystemSwitch'
import { readSession } from '@/session'
import { BeforeLogoutContext } from './beforeLogout'
import styles from '@shared/layouts/HeaderBar.module.css'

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
  const navigate = useNavigate()
  const session = readSession()
  const { label, rtl } = useLanguage()
  const [open, setOpen] = useState(false)
  const name = session?.nickName || session?.userName || '用户'
  const beforeLogoutRef = useContext(BeforeLogoutContext)
  const loggingOut = useRef(false)

  async function logout() {
    setOpen(false)
    if (loggingOut.current) return
    loggingOut.current = true
    try {
      if (beforeLogoutRef?.current && !(await beforeLogoutRef.current())) return
      await sso.logout()
      await navigate('/login', { replace: true })
    } catch {
      message.error('退出失败，请检查网络后重试')
    } finally {
      loggingOut.current = false
    }
  }

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: label('Logout'),
      onClick: () => void logout()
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
              className={styles.menuButton}
              aria-label={label('Navigation')}
              aria-haspopup="dialog"
              aria-expanded={navigationOpen}
            />
            {breadcrumb && breadcrumb.length > 0 && (
              <Breadcrumb className={styles.breadcrumb} items={breadcrumb} />
            )}
          </>
        ) : (
          <>
            <Button
              type="text"
              icon={collapsed !== rtl ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={onToggleCollapsed}
              className={styles.collapseButton}
              aria-label={label(collapsed ? 'Expand' : 'Collapse')}
            />
            {menuTools}
            {breadcrumb && breadcrumb.length > 0 && (
              <Breadcrumb className={styles.pageCrumb} items={breadcrumb} />
            )}
          </>
        )}
      </div>
      <div className={styles.actions}>
        <LanguageSwitcher />
        <ThemeSwitch compactOnNarrow />
        <SystemSwitch sso={sso} />
        <Dropdown
          trigger={['click']}
          open={open}
          onOpenChange={setOpen}
          menu={{ items: userMenuItems }}
          placement={rtl ? 'bottomLeft' : 'bottomRight'}
        >
          <button
            type="button"
            className={styles.userMenu}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label={label('Account')}
            title={name}
          >
            <UserOutlined aria-hidden />
            <span className={styles.userName}>{name}</span>
          </button>
        </Dropdown>
      </div>
    </header>
  )
}
