import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Breadcrumb, Button, Dropdown, Modal } from 'antd'
import {
  LogoutOutlined,
  MenuFoldOutlined,
  MenuOutlined,
  MenuUnfoldOutlined,
  UserOutlined
} from '@ant-design/icons'
import type { BreadcrumbProps, MenuProps } from 'antd'
import ThemeSwitch from '@/components/ThemeSwitch'
import { clearSession, readSession } from '@/session'
import styles from './HeaderBar.module.css'

export default function HeaderBar({
  mobile,
  navigationOpen,
  onOpenNavigation,
  collapsed = false,
  onToggleCollapsed,
  breadcrumb
}: {
  mobile: boolean
  navigationOpen: boolean
  onOpenNavigation: () => void
  collapsed?: boolean
  onToggleCollapsed?: () => void
  breadcrumb?: BreadcrumbProps['items']
}) {
  const navigate = useNavigate()
  const session = readSession()
  const [open, setOpen] = useState(false)
  const name = session?.nickName || session?.userName || '用户'

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: () => {
        setOpen(false)
        Modal.confirm({
          title: '确认退出',
          content: '确定要退出登录吗？',
          onOk: () => {
            clearSession()
            navigate('/login', { replace: true })
          }
        })
      }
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
              aria-label="打开导航菜单"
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
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={onToggleCollapsed}
              className={styles.collapseButton}
              aria-label={collapsed ? '展开菜单' : '收起菜单'}
            />
            {breadcrumb && breadcrumb.length > 0 && (
              <Breadcrumb className={styles.pageCrumb} items={breadcrumb} />
            )}
          </>
        )}
      </div>
      <div className={styles.actions}>
        <ThemeSwitch compactOnNarrow />
        <Dropdown
          trigger={['click']}
          open={open}
          onOpenChange={setOpen}
          menu={{ items: userMenuItems }}
          placement="bottomRight"
        >
          <button
            type="button"
            className={styles.userMenu}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-label="账号菜单"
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
