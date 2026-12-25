import { DeniedActions } from '@shared/useFunctionAccess'
import { Suspense, useEffect } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { ConfigProvider, Drawer, Layout, Menu, Spin } from 'antd'
import MenuTools from '@shared/components/MenuTools'
import useSidebar, { type SidebarNode } from '@shared/layouts/useSidebar'
import { fetchMenuTree } from '@/api/auth'
import PageErrorBoundary from '@/components/PageErrorBoundary'
import { useApp } from '@/store/AppContext'
import { menuIcon } from './menuIcons'
import useLanguage from '@shared/i18n/useLanguage'
import HeaderBar from './HeaderBar'
import styles from '@shared/layouts/BasicLayout.module.css'
import { redirectUnauthenticated } from '@/auth/loginRedirect'
import useMediaQuery from '@/components/useMediaQuery'
import { appEmblem, appName, MenuCodeContext } from '@/branding'

const { Sider, Content } = Layout

function iconFor(node: SidebarNode) {
  return menuIcon(node.menuIcon)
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
  const isMobile = useMediaQuery('(max-width: 767px)')
  const { chain, headerProps, menuProps, menuRef, menuTheme, toolsProps, closeNavigation } =
    useSidebar({
      menus,
      location,
      isMobile,
      iconFor,
      onNavigate: (path) => void navigate(path)
    })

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

  if (!isLoggedIn) {
    return null
  }

  const { collapsed, navigationOpen } = headerProps
  const tools = <MenuTools {...toolsProps} />
  // 两种导航呈现分别挂载，避免旧内联节点在浮层中继续执行退出动画并抢走键盘焦点。
  const navigation = (
    <ConfigProvider theme={menuTheme}>
      <Menu
        key={menuProps.inlineCollapsed ? 'collapsed' : 'inline'}
        ref={menuRef}
        className={styles.menu}
        {...menuProps}
      />
    </ConfigProvider>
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
            {...headerProps}
            menuTools={tools}
            breadcrumb={
              chain.length > 1 ? chain.map((node) => ({ title: menuLabel(node) })) : undefined
            }
          />
          <Content className={styles.content}>
            <PageErrorBoundary resetKey={`${session.revision}:${location.key}`}>
              <Suspense
                fallback={<Spin size="large" style={{ display: 'block', margin: '100px auto' }} />}
              >
                <MenuCodeContext.Provider value={chain.at(-1)?.menuCode}>
                  <DeniedActions.Provider value={chain.at(-1)?.deniedActions}>
                    <Outlet />
                  </DeniedActions.Provider>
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
        open={navigationOpen}
        onClose={closeNavigation}
        extra={isMobile && tools}
        classNames={{ body: styles.drawerBody ?? '' }}
        focusable={{ trap: true, focusTriggerAfterClose: true }}
      >
        {isMobile && navigation}
      </Drawer>
    </Layout>
  )
}
