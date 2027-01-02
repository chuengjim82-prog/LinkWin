import { ListHistory } from '@shared/hooks/ListHistory'
import PageErrorBoundary, { PageLoading } from '@shared/components/PageErrorBoundary'
import { useServiceText } from '@/i18n/serviceLanguage'
import useQuoteText from '@/i18n/useQuoteText'
import { DeniedActions } from '@shared/useFunctionAccess'
import useDocumentTitle from '@shared/i18n/useDocumentTitle'
import {
  lazy,
  Suspense,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode
} from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { message } from 'antd'
import IconGlyph from '@shared/components/icons/IconGlyph'
import Workspace from '@shared/layouts/Workspace'
import useSidebar, { type SidebarNode, type MenuStatus } from '@shared/layouts/useSidebar'
import {
  AccountBookOutlined,
  AppstoreOutlined,
  BankOutlined,
  CompassOutlined,
  CheckCircleOutlined,
  ContainerOutlined,
  TruckOutlined,
  HomeOutlined,
  DollarOutlined,
  EnvironmentOutlined,
  FileDoneOutlined,
  FileTextOutlined,
  IdcardOutlined,
  GlobalOutlined,
  PaperClipOutlined,
  PayCircleOutlined,
  SafetyCertificateOutlined,
  ShopOutlined,
  TagsOutlined,
  TeamOutlined
} from '@ant-design/icons'
import useMediaQuery from '@/components/useMediaQuery'
import { businessPages } from '@/businessPages'
import mark from '@/assets/lw-mark.svg'
import { fetchMenuTree } from '@/api/Auth/Login'

import { readSession } from '@/session'
import useLanguage, { getLanguage } from '@shared/i18n/useLanguage'
import { sso } from '@/sso'
import type { PasswordChange } from '@shared/sso'
import { clearRememberedCredentials } from '@/pages/LoginPage/rememberedCredentials'
import { BeforeLogoutContext } from './beforeLogout'

const HomePage = lazy(() => import('@/pages/HomePage'))

const menuIcons: Record<string, ReactNode> = {
  '/order/sea-order': <ContainerOutlined />,
  '/base/serv6-status': <CheckCircleOutlined />,
  '/finis/fee-item-x': <AccountBookOutlined />,
  '/basc/currency': <DollarOutlined />,
  '/basc/company': <BankOutlined />,
  '/basc/country': <GlobalOutlined />,
  '/basc/city': <CompassOutlined />,
  '/base/cust-port': <EnvironmentOutlined />,
  '/base/pod-port': <ContainerOutlined />,
  '/base/dlv-route': <TruckOutlined />,
  '/base/services': <TagsOutlined />,
  '/base/serv5-attn': <PaperClipOutlined />,
  '/base/serv4-item-attn': <PaperClipOutlined />,
  '/finis/fee-item': <AccountBookOutlined />,
  '/base/serv4-item-cost': <PayCircleOutlined />,
  '/base/customer': <TeamOutlined />,
  '/finsxs/bj-tpl-info': <FileTextOutlined />,
  '/finscg/bj-tpl-info': <FileTextOutlined />,
  '/finsxs/bj-info': <FileDoneOutlined />,
  '/base/consignee': <IdcardOutlined />,
  '/base/consignee-no': <SafetyCertificateOutlined />,
  '/finscg/bj-info': <FileDoneOutlined />,
  '/base/cs-receiver': <EnvironmentOutlined />,
  '/base/supplier': <ShopOutlined />
}

function iconFor(node: SidebarNode) {
  if (node.menuIcon) return <IconGlyph name={node.menuIcon} decorative />
  if (node.menuUrl === '/home') return <HomeOutlined />
  return menuIcons[node.menuUrl] ?? <AppstoreOutlined />
}

export function Shell() {
  const { t, menuLabel, ui, reference } = useLanguage()
  const quoteText = useQuoteText()
  const serviceText = useServiceText()
  const appTitle = t('Common.Menu', 'AppTitle', reference.text('Log.Bzss'))
  const navigate = useNavigate()
  const location = useLocation()
  const beforeLogoutRef = useContext(BeforeLogoutContext)
  const loggingOut = useRef(false)

  async function endSession(action: () => Promise<void>) {
    if (loggingOut.current) return false
    loggingOut.current = true
    try {
      if (beforeLogoutRef?.current && !(await beforeLogoutRef.current())) return false
      await action()
      await navigate('/login', { replace: true })
      return true
    } finally {
      loggingOut.current = false
    }
  }

  function changePassword(values: PasswordChange) {
    return endSession(async () => {
      const userName = await sso.changePassword(values)
      try {
        clearRememberedCredentials(userName)
      } catch {
        message.warning(reference.text('Login.Clear'))
      }
    })
  }

  async function logout() {
    try {
      await endSession(() => sso.logout())
    } catch {
      message.error(ui('Message.LogoutFailed'))
    }
  }

  const content = useRef<HTMLElement>(null)
  const offsets = useRef(new Map<string, number>())
  const isMobile = useMediaQuery('(max-width: 767px)')
  // 桌面抽屉与背景单据共享滚动位置，手机独立表单从顶部开始。
  const state: unknown = location.state
  const parent =
    state && typeof state === 'object' && 'quoteParent' in state ? state.quoteParent : null
  const pathname = !isMobile && typeof parent === 'string' && parent ? parent : location.pathname
  useLayoutEffect(() => {
    // 仅保留当前路径的上级页面位置，重新打开子页时从顶部开始。
    const positions = offsets.current
    const top = positions.get(pathname) ?? 0
    for (const path of positions.keys()) {
      if (!pathname.startsWith(path + '/')) positions.delete(path)
    }
    content.current?.scrollTo(0, top)
  }, [pathname])
  const session = readSession()
  const token = session?.token
  const [menus, setMenus] = useState<SidebarNode[]>([])
  const [menuStatus, setMenuStatus] = useState<MenuStatus>('loading')
  const [menuRevision, setMenuRevision] = useState(0)
  const creatingSeaOrder = location.pathname === '/order/sea-order/new'
  const menuPath = creatingSeaOrder ? '/order/sea-order' : location.pathname
  const activePath = menuPath.match(/^\/(?:finscg|finsxs)\/bj-(?:tpl-)?info(?=\/)/)?.[0] ?? menuPath
  const sidebar = useSidebar({
    account: session?.userName ?? '',
    menus,
    location,
    activePath,
    isMobile,
    iconFor,
    onNavigate: (path) => void navigate(path)
  })

  useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    fetchMenuTree(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        setMenus(result)
        setMenuStatus('ready')
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        setMenuStatus('failed')
        message.error(error instanceof Error ? error.message : getLanguage().ui('Menu.Failed'))
      })
    return () => controller.abort()
  }, [token, menuRevision])

  const businessPage = businessPages.find((page) => page.path === activePath)
  const BusinessPage = businessPage?.Page
  const pageTitles: Record<string, string> = {
    '/base/serv5-attn': serviceText('Serv5Attn.Title'),
    '/finis/fee-item': serviceText('FeeItem.MenuTitle'),
    '/finis/fee-item-x': serviceText('FeeItemX.Title'),
    '/base/services': serviceText('Services.Title'),
    '/finscg/bj-info': quoteText('PurchaseQuotes'),
    '/finscg/bj-tpl-info': quoteText('PurchaseTemplates'),
    '/finsxs/bj-info': quoteText('SalesQuotes'),
    '/finsxs/bj-tpl-info': quoteText('SalesTemplates')
  }
  const fallbackTitle =
    pageTitles[activePath] ?? reference.page(activePath)?.title ?? businessPage?.title
  const { chain } = sidebar
  const current = chain.at(-1)
  const title = creatingSeaOrder
    ? t('Common.Menu', 'bzss.sea-orders.new', '新增海运订单')
    : current
      ? menuLabel(current)
      : activePath === '/home'
        ? t('Common.Menu', 'home', reference.text('Home.Title'))
        : activePath === '/base/serv6-status'
          ? ui('Form.Serv6Status')
          : fallbackTitle
  useDocumentTitle(title, appTitle)
  if (!session) return <Navigate to="/login" replace />
  return (
    <Workspace
      appTitle={appTitle}
      brand={
        <Link to="/home" aria-label={appTitle}>
          <img src={mark} alt="" />
          <span>{appTitle}</span>
        </Link>
      }
      name={session.nickName || session.userName}
      onChangePassword={changePassword}
      onLogout={() => void logout()}
      sidebar={sidebar}
      menuStatus={menuStatus}
      onRetryMenus={() => {
        setMenuStatus('loading')
        setMenuRevision((v) => v + 1)
      }}
      trail={title ? [...chain.slice(0, -1).map(menuLabel), title] : []}
      contentRef={content}
      onScroll={(event) => offsets.current.set(pathname, event.currentTarget.scrollTop)}
    >
      <DeniedActions.Provider value={current?.deniedActions}>
        <ListHistory key={session.userName} entry={location.key}>
          <PageErrorBoundary resetKey={location.key}>
            <Suspense fallback={<PageLoading />}>
              {activePath === '/home' ? (
                <HomePage name={session.nickName || session.userName} />
              ) : BusinessPage ? (
                <BusinessPage />
              ) : (
                <Navigate to="/home" replace />
              )}
            </Suspense>
          </PageErrorBoundary>
        </ListHistory>
      </DeniedActions.Provider>
    </Workspace>
  )
}
