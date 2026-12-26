import { ListHistory } from '@shared/hooks/ListHistory'
import PageErrorBoundary, { PageLoading } from '@shared/components/PageErrorBoundary'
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
import { api } from '@/api'

import { findResource } from '@/resources'
import { readSession } from '@/session'
import useLanguage, { getLanguage } from '@shared/i18n/useLanguage'
import { sso } from '@/sso'
import type { PasswordChange } from '@shared/sso'
import { clearRememberedCredentials } from '@/pages/LoginPage/rememberedCredentials'
import { BeforeLogoutContext } from './beforeLogout'

const HomePage = lazy(() => import('@/pages/HomePage'))
const SeaOrderPage = lazy(() => import('@/pages/SeaOrderPage'))
const FeesPage = lazy(() => import('@/pages/FeesPage'))
const AttnPage = lazy(() => import('@/pages/AttnPage'))
const CostPage = lazy(() => import('@/pages/CostPage'))
const ServicesPage = lazy(() => import('@/pages/ServicesPage'))
const BjTemplatePage = lazy(() => import('@/pages/BjTemplatePage'))
const CgBjTemplatePage = lazy(() => import('@/pages/CgBjTemplatePage'))
const BjQuotePage = lazy(() => import('@/pages/BjQuotePage'))
const CgBjQuotePage = lazy(() => import('@/pages/CgBjQuotePage'))
const ConsigneePage = lazy(() => import('@/pages/ConsigneePage'))
const ResourcePage = lazy(() =>
  import('@/components/Resource/ResourcePage').then((m) => ({ default: m.ResourcePage }))
)

const appsCode = 'BZSS'

const menuIcons: Record<string, ReactNode> = {
  'sea-orders': <ContainerOutlined />,
  'serv5-statuses': <CheckCircleOutlined />,
  'fee-item-x': <AccountBookOutlined />,
  currencies: <DollarOutlined />,
  companies: <BankOutlined />,
  countries: <GlobalOutlined />,
  cities: <CompassOutlined />,
  'serv-kinds': <TagsOutlined />,
  'serv4-item-attns': <PaperClipOutlined />,
  'fee-items': <AccountBookOutlined />,
  'serv4-item-costs': <PayCircleOutlined />,
  customers: <TeamOutlined />,
  'bj-templates': <FileTextOutlined />,
  'cg-bj-templates': <FileTextOutlined />,
  'bj-quotes': <FileDoneOutlined />,
  consignees: <IdcardOutlined />,
  'consignee-nos': <SafetyCertificateOutlined />,
  'cg-bj-quotes': <FileDoneOutlined />,
  'customer-receivers': <EnvironmentOutlined />,
  suppliers: <ShopOutlined />
}

function isSidebarNode(value: unknown): value is SidebarNode {
  return (
    !!value &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    'id' in value &&
    typeof value.id === 'number' &&
    Number.isSafeInteger(value.id) &&
    value.id > 0 &&
    (!('menuCode' in value) || typeof value.menuCode === 'string') &&
    (!('menuIcon' in value) || typeof value.menuIcon === 'string') &&
    'menuName' in value &&
    typeof value.menuName === 'string' &&
    'menuUrl' in value &&
    typeof value.menuUrl === 'string' &&
    'children' in value &&
    Array.isArray(value.children) &&
    value.children.every(isSidebarNode)
  )
}

function iconFor(node: SidebarNode) {
  if (node.menuIcon) return <IconGlyph name={node.menuIcon} decorative />
  if (node.menuUrl === '/home') return <HomeOutlined />
  const key = node.menuUrl.replace(/^\//, '')
  return menuIcons[key] ?? <AppstoreOutlined />
}

export function Shell() {
  const { t, menuLabel, ui, reference } = useLanguage()
  const quoteText = useQuoteText()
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
  const creatingSeaOrder = location.pathname === '/sea-orders/new'
  const menuPath = creatingSeaOrder ? '/sea-orders' : location.pathname
  const activePath = menuPath.match(/^\/(?:cg-)?bj-(?:quotes|templates)(?=\/)/)?.[0] ?? menuPath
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
    let cancelled = false
    api<unknown>(`/base/api/auth/menus?appsCode=${appsCode}`)
      .then((result) => {
        if (cancelled) return
        if (!Array.isArray(result) || !result.every(isSidebarNode)) {
          throw new Error(getLanguage().ui('Menu.Invalid'))
        }
        setMenus(result)
        setMenuStatus('ready')
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setMenuStatus('failed')
        message.error(error instanceof Error ? error.message : getLanguage().ui('Menu.Failed'))
      })
    return () => {
      cancelled = true
    }
  }, [token, menuRevision])

  const key = menuPath.replace(/^\//, '')
  const resource = findResource(key)
  const businessPage = businessPages.find((page) => page.path === menuPath)
  const BusinessPage = businessPage?.Page
  const templatePage = key === 'bj-templates' || key.startsWith('bj-templates/')
  const cgTemplatePage = key === 'cg-bj-templates' || key.startsWith('cg-bj-templates/')
  const cgQuotePage = key === 'cg-bj-quotes' || key.startsWith('cg-bj-quotes/')
  const quotePage = key === 'bj-quotes' || key.startsWith('bj-quotes/')
  const consigneePage = key === 'consignees'
  const fallbackTitle =
    key === 'sea-orders'
      ? creatingSeaOrder
        ? '新增海运订单'
        : '海运订单管理'
      : cgQuotePage
        ? quoteText('PurchaseQuotes')
        : cgTemplatePage
          ? quoteText('PurchaseTemplates')
          : quotePage
            ? quoteText('SalesQuotes')
            : templatePage
              ? quoteText('SalesTemplates')
              : consigneePage
                ? '提单收件人'
                : key === 'serv-kinds'
                  ? '产品服务'
                  : (businessPage?.title ?? resource?.title)
  const { chain } = sidebar
  const current = chain.at(-1)
  const title = creatingSeaOrder
    ? t('Common.Menu', 'bzss.sea-orders.new', '新增海运订单')
    : current
      ? menuLabel(current)
      : key === 'home'
        ? t('Common.Menu', 'home', reference.text('Home.Title'))
        : key === 'serv5-statuses'
          ? ui('Form.OrderStatus')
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
              {key === 'home' ? (
                <HomePage name={session.nickName || session.userName} />
              ) : cgQuotePage ? (
                <CgBjQuotePage />
              ) : cgTemplatePage ? (
                <CgBjTemplatePage />
              ) : quotePage ? (
                <BjQuotePage />
              ) : templatePage ? (
                <BjTemplatePage />
              ) : consigneePage ? (
                <ConsigneePage />
              ) : key === 'sea-orders' ? (
                <SeaOrderPage creating={creatingSeaOrder} />
              ) : key === 'fee-items' && resource ? (
                <FeesPage resource={resource} />
              ) : key === 'serv-kinds' ? (
                <ServicesPage />
              ) : key === 'serv4-item-attns' ? (
                <AttnPage />
              ) : key === 'serv4-item-costs' ? (
                <CostPage />
              ) : BusinessPage ? (
                <BusinessPage />
              ) : resource ? (
                <ResourcePage key={resource.key} resource={resource} />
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
