import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Drawer, Layout, Menu, message } from 'antd'
import type { MenuProps } from 'antd'
import {
  AppstoreOutlined,
  DollarOutlined,
  SettingOutlined,
  TagsOutlined
} from '@ant-design/icons'
import useMediaQuery from '@/components/useMediaQuery'
import mark from '@/assets/lw-mark.png'
import { api } from '@/api'
import { ResourcePage } from '@/pages/ResourcePage'
import { findResource } from '@/resources'
import { readSession } from '@/session'
import HeaderBar from './HeaderBar'
import styles from './Shell.module.css'

const { Sider, Content } = Layout
const appsCode = 'BZSS'

type MenuNode = {
  id: number
  parentId: number
  menuName: string
  menuUrl: string
  menuIcon: string
  children: MenuNode[]
}

const menuIcons: Record<string, ReactNode> = {
  currencies: <DollarOutlined />,
  'option-types': <AppstoreOutlined />,
  'option-items': <TagsOutlined />,
  parameters: <SettingOutlined />
}

function isMenuNode(value: unknown): value is MenuNode {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    'id' in value &&
    typeof value.id === 'number' &&
    Number.isSafeInteger(value.id) &&
    value.id > 0 &&
    'menuName' in value &&
    typeof value.menuName === 'string' &&
    'menuUrl' in value &&
    typeof value.menuUrl === 'string' &&
    'children' in value &&
    Array.isArray(value.children) &&
    value.children.every(isMenuNode)
  )
}

function iconFor(node: MenuNode) {
  const key = node.menuUrl.replace(/^\//, '')
  return menuIcons[key] ?? <AppstoreOutlined />
}

function toMenuItem(node: MenuNode): NonNullable<MenuProps['items']>[number] {
  const icon = iconFor(node)
  if (node.children.length) {
    return {
      key: node.menuUrl || `dir-${node.id}`,
      icon,
      label: node.menuName,
      children: node.children.map(toMenuItem)
    }
  }
  return {
    key: node.menuUrl || `item-${node.id}`,
    icon,
    label: node.menuName
  }
}

export function Shell() {
  const navigate = useNavigate()
  const location = useLocation()
  const session = readSession()
  const token = session?.token
  const [collapsed, setCollapsed] = useState(false)
  const isMobile = useMediaQuery('(max-width: 767px)')
  const [navOpen, setNavOpen] = useState(false)
  const [menus, setMenus] = useState<MenuNode[]>([])

  useEffect(() => {
    if (!token) return
    let cancelled = false
    api<unknown>(`/base/api/auth/menus?appsCode=${appsCode}`)
      .then((result) => {
        if (cancelled) return
        if (!Array.isArray(result) || !result.every(isMenuNode)) {
          message.error('菜单数据格式不正确')
          setMenus([])
          return
        }
        setMenus(result)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setMenus([])
        message.error(error instanceof Error ? error.message : '菜单加载失败')
      })
    return () => {
      cancelled = true
    }
  }, [token])

  if (!session) return <Navigate to="/login" replace />

  const key = location.pathname.replace(/^\//, '')
  const resource = findResource(key)
  const navigation = (
    <Menu
      className={styles.menu}
      mode="inline"
      inlineIndent={12}
      inlineCollapsed={!isMobile && collapsed}
      selectedKeys={[location.pathname]}
      onClick={({ key: next }) => {
        if (next.startsWith('/')) {
          void navigate(next)
          setNavOpen(false)
        }
      }}
      items={menus.map(toMenuItem)}
    />
  )

  return (
    <Layout className={styles.layout}>
      <Layout className={styles.body}>
        {!isMobile && (
          <Sider className={styles.sider} width={220} collapsedWidth={56} collapsed={collapsed} trigger={null}>
            <Link className={styles.siderBrand} to="/currencies" aria-label={collapsed ? '业务系统' : undefined}>
              <img src={mark} alt="" />
              <span>业务系统</span>
            </Link>
            {navigation}
          </Sider>
        )}
        <Layout className={styles.main}>
          <HeaderBar
            mobile={isMobile}
            navigationOpen={navOpen}
            onOpenNavigation={() => setNavOpen(true)}
            collapsed={collapsed}
            onToggleCollapsed={() => setCollapsed((value) => !value)}
            breadcrumb={resource ? [{ title: resource.title }] : undefined}
          />
          <Content className={styles.content}>
            {resource ? (
              <ResourcePage key={resource.key} resource={resource} />
            ) : (
              <Navigate to="/currencies" replace />
            )}
          </Content>
        </Layout>
      </Layout>
      <Drawer
        title="业务系统"
        placement="left"
        size="min(288px, calc(100vw - 32px))"
        open={isMobile && navOpen}
        onClose={() => setNavOpen(false)}
        classNames={{ body: styles.drawerBody }}
      >
        {isMobile && navigation}
      </Drawer>
    </Layout>
  )
}
