import { Suspense, useEffect, useMemo, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Drawer, Layout, Menu, Spin } from 'antd'
import type { MenuProps } from 'antd'
import { fetchMenuTree } from '@/api/auth'
import PageErrorBoundary from '@/components/PageErrorBoundary'
import { useApp } from '@/store/AppContext'
import { menuIcon } from './menuIcons'
import useLanguage from '@shared/i18n/useLanguage'
import HeaderBar from './HeaderBar'
import styles from '@shared/layouts/BasicLayout.module.css'
import type { MenuNode } from '@/types/auth'
import { redirectUnauthenticated } from '@/auth/loginRedirect'
import useMediaQuery from '@/components/useMediaQuery'
import { appEmblem, appName, MenuCodeContext } from '@/branding'

const { Sider, Content } = Layout

type MenuItemResult = NonNullable<MenuProps['items']>[number]

function toMenuItem(
  node: MenuNode,
  menuLabel: ReturnType<typeof useLanguage>['menuLabel']
): MenuItemResult {
  const icon = menuIcon(node.menuIcon)
  if (node.children?.length) {
    return {
      key: node.menuUrl || `dir-${node.id}`,
      icon,
      label: menuLabel(node),
      children: node.children.map((child) => toMenuItem(child, menuLabel))
    }
  }
  return {
    key: node.menuUrl || `item-${node.id}`,
    icon,
    label: menuLabel(node)
  }
}

function directoryKeys(nodes: MenuNode[]): string[] {
  return nodes.flatMap((node) =>
    node.children?.length ? [node.menuUrl || `dir-${node.id}`, ...directoryKeys(node.children)] : []
  )
}

function findChain(nodes: MenuNode[], pathname: string, trail: MenuNode[] = []): MenuNode[] {
  for (const node of nodes) {
    const next = [...trail, node]
    if (node.menuUrl === pathname) return next
    if (node.children?.length) {
      const hit = findChain(node.children, pathname, next)
      if (hit.length) return hit
    }
  }
  return []
}

export default function BasicLayout() {
  const { session } = useApp()
  // 会话变更重建整个业务区域，丢弃旧账号的表单、分页及关联选项。
  return <SessionLayout key={session.revision} />
}

function SessionLayout() {
  const { rtl, t, menuLabel } = useLanguage()
  const appTitle = t('Common.Menu', 'AppTitle', appName)
  const {
    isLoggedIn,
    menus,
    setMenus,
    menuRefreshVersion,
    refreshMenus,
    isCurrentSession,
    session
  } = useApp()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [openKeys, setOpenKeys] = useState<string[]>([])
  // 折叠后的浮层单独管理，关闭浮层时仍保留侧栏目录的展开状态。
  const [popupOpenKeys, setPopupOpenKeys] = useState<string[]>([])
  const [expandedChain, setExpandedChain] = useState<MenuNode[]>([])
  const [seededMenus, setSeededMenus] = useState<MenuNode[]>([])
  const isMobile = useMediaQuery('(max-width: 767px)')
  const collapsedNavigation = !isMobile && collapsed
  const [mobileNavigation, setMobileNavigation] = useState({ viewport: isMobile, open: false })

  // 断点变化只切换导航呈现，Outlet 始终留在原位置，未提交表单不会被卸载。
  if (mobileNavigation.viewport !== isMobile) {
    setMobileNavigation({ viewport: isMobile, open: false })
    setPopupOpenKeys([])
  }
  const closeNavigation = () => setMobileNavigation({ viewport: isMobile, open: false })

  useEffect(() => {
    if (!isLoggedIn) {
      redirectUnauthenticated(location.pathname + location.search + location.hash)
    }
  }, [isLoggedIn, location.pathname, location.search, location.hash])

  useEffect(() => {
    if (!isLoggedIn) return
    let cancelled = false
    fetchMenuTree()
      .then((tree) => {
        if (!cancelled && isCurrentSession()) setMenus(tree)
      })
      .catch(() => {
        // 刷新失败保留当前导航；错误提示沿用请求拦截器，不能误报菜单保存失败。
      })
    return () => {
      cancelled = true
    }
    // refreshMenus 随会话变化，更换会话时也必须使旧请求失效。
  }, [isLoggedIn, setMenus, menuRefreshVersion, refreshMenus, isCurrentSession])

  const chain = useMemo(() => findChain(menus, location.pathname), [menus, location.pathname])

  // 菜单第一次到达时展开全部目录。之后只补当前页的父级，手动收起的目录保持收起。
  if (seededMenus !== menus || expandedChain !== chain) {
    const previous = new Set(directoryKeys(seededMenus))
    const added = directoryKeys(menus).filter((key) => !previous.has(key))
    const parentKeys = chain.slice(0, -1).map((node) => node.menuUrl || `dir-${node.id}`)
    if (seededMenus !== menus) setSeededMenus(menus)
    if (expandedChain !== chain) setExpandedChain(chain)
    if (added.length || expandedChain !== chain) {
      setOpenKeys((current) => [...new Set([...current, ...added, ...parentKeys])])
    }
  }

  if (!isLoggedIn) {
    return null
  }

  // 两种导航呈现分别挂载，避免旧内联节点在浮层中继续执行退出动画并抢走键盘焦点。
  const navigation = (
    <Menu
      key={collapsedNavigation ? 'collapsed' : 'inline'}
      className={styles.menu}
      mode="inline"
      inlineIndent={12}
      inlineCollapsed={collapsedNavigation}
      selectedKeys={[location.pathname]}
      openKeys={collapsedNavigation ? popupOpenKeys : openKeys}
      onOpenChange={collapsedNavigation ? setPopupOpenKeys : setOpenKeys}
      onClick={({ key, domEvent }) => {
        if (key.startsWith('/')) {
          // 叶子项 Enter 已完成选择，阻止冒泡后又被菜单当作展开操作。
          if (domEvent.type === 'keydown') domEvent.stopPropagation()
          setPopupOpenKeys([])
          void navigate(key)
          closeNavigation()
        }
      }}
      items={menus.map((node) => toMenuItem(node, menuLabel))}
    />
  )

  return (
    <Layout className={styles.layout}>
      <Layout className={styles.body}>
        {!isMobile && (
          <Sider
            className={styles.sider}
            width={220}
            collapsedWidth={56}
            collapsed={collapsed}
            trigger={null}
          >
            <Link
              className={styles.siderBrand}
              to="/home"
              aria-label={collapsed ? appTitle : undefined}
            >
              <img src={appEmblem} alt="" />
              <span>{appTitle}</span>
            </Link>
            {navigation}
          </Sider>
        )}
        <Layout className={styles.main}>
          <HeaderBar
            mobile={isMobile}
            navigationOpen={isMobile && mobileNavigation.open}
            onOpenNavigation={() => setMobileNavigation({ viewport: isMobile, open: true })}
            collapsed={collapsed}
            onToggleCollapsed={() => {
              setPopupOpenKeys([])
              setCollapsed((value) => !value)
            }}
            breadcrumb={
              chain.length > 1 ? chain.map((node) => ({ title: menuLabel(node) })) : undefined
            }
          />
          <Content
            className={styles.content}
            data-dashboard={location.pathname === '/home' || undefined}
          >
            <PageErrorBoundary resetKey={`${session.revision}:${location.key}`}>
              <Suspense
                fallback={<Spin size="large" style={{ display: 'block', margin: '100px auto' }} />}
              >
                <MenuCodeContext.Provider value={chain.at(-1)?.menuCode}>
                  <Outlet />
                </MenuCodeContext.Provider>
              </Suspense>
            </PageErrorBoundary>
          </Content>
        </Layout>
      </Layout>
      <Drawer
        title={appTitle}
        placement={rtl ? 'right' : 'left'}
        size="min(288px, calc(100vw - 32px))"
        open={isMobile && mobileNavigation.open}
        onClose={closeNavigation}
        classNames={{ body: styles.drawerBody ?? '' }}
        focusable={{ trap: true, focusTriggerAfterClose: true }}
      >
        {isMobile && navigation}
      </Drawer>
    </Layout>
  )
}
