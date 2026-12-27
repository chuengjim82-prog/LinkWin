import { ListHistory } from '@shared/hooks/ListHistory'
import { DeniedActions } from '@shared/useFunctionAccess'
import { Suspense, useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { HomeOutlined, FolderOutlined, FileTextOutlined } from '@ant-design/icons'
import { businessPages } from '@/businessPages'
import Workspace from '@shared/layouts/Workspace'
import useSidebar, { type SidebarNode, type MenuStatus } from '@shared/layouts/useSidebar'
import { fetchMenuTree } from '@/api/Auth/Login'
import PageErrorBoundary, { PageLoading } from '@shared/components/PageErrorBoundary'
import { useApp } from '@/store/AppContext'
import { menuIcon } from './menuIcons'
import useLanguage from '@shared/i18n/useLanguage'
import { redirectUnauthenticated } from '@/auth/loginRedirect'
import useMediaQuery from '@/components/useMediaQuery'
import { appEmblem, MenuCodeContext } from '@/branding'

function iconFor(node: SidebarNode) {
  if (node.menuIcon) return menuIcon(node.menuIcon)
  if (node.menuUrl === '/home') return <HomeOutlined aria-hidden />
  return node.children.length ? <FolderOutlined aria-hidden /> : <FileTextOutlined aria-hidden />
}

export default function BasicLayout() {
  const { session } = useApp()
  // 会话变更重建整个业务区域，丢弃旧账号的表单、分页及关联选项。
  return <SessionLayout key={session.revision} />
}

function SessionLayout() {
  const { t, menuLabel, reference } = useLanguage()
  const appTitle = t('Common.Menu', 'AppTitle', reference.text('Home.App'))
  const {
    user,
    changePassword,
    logout,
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
  const [menuStatus, setMenuStatus] = useState<MenuStatus>('loading')
  const sidebar = useSidebar({
    account: user?.userName ?? '',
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
        if (cancelled || !isCurrentSession()) return
        setMenus(tree)
        setMenuStatus('ready')
      })
      .catch(() => {
        // 首次加载失败可重试，刷新失败时继续使用已有菜单。
        if (!cancelled && isCurrentSession()) setMenuStatus('failed')
      })
    return () => {
      cancelled = true
    }
    // refreshMenus 随会话变化，更换会话时也必须使旧请求失效。
  }, [isLoggedIn, setMenus, menuRefreshVersion, refreshMenus, isCurrentSession])

  if (!isLoggedIn) {
    return null
  }

  const { chain } = sidebar
  const trail = chain.map(menuLabel)
  if (!trail.length) {
    const title =
      location.pathname === '/home'
        ? reference.text('Home.Title')
        : (reference.page(location.pathname, true)?.manage ??
          businessPages.find((page) => page.path === location.pathname)?.title)
    if (title) trail.push(title)
  }
  return (
    <Workspace
      appTitle={appTitle}
      brand={
        <Link to="/home" aria-label={appTitle}>
          <img src={appEmblem} alt="" />
          <span>{appTitle}</span>
        </Link>
      }
      name={user?.nickName || user?.userName || reference.text('Login.User')}
      onChangePassword={changePassword}
      onLogout={() => void logout()}
      sidebar={sidebar}
      menuStatus={menuStatus}
      onRetryMenus={() => {
        setMenuStatus('loading')
        refreshMenus()
      }}
      trail={trail}
    >
      <ListHistory key={session.revision} entry={location.key}>
        <PageErrorBoundary resetKey={`${session.revision}:${location.key}`}>
          <Suspense fallback={<PageLoading />}>
            <MenuCodeContext.Provider value={chain.at(-1)?.menuCode}>
              <DeniedActions.Provider value={chain.at(-1)?.deniedActions}>
                <Outlet />
              </DeniedActions.Provider>
            </MenuCodeContext.Provider>
          </Suspense>
        </PageErrorBoundary>
      </ListHistory>
    </Workspace>
  )
}
