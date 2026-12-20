import useDocumentTitle from '@shared/i18n/useDocumentTitle'
import { lazy, Suspense } from 'react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Drawer, Layout, Menu, message } from 'antd'
import type { MenuProps } from 'antd'
import {
  AccountBookOutlined,
  AppstoreOutlined,
  BankOutlined,
  CompassOutlined,
  ContainerOutlined,
  DollarOutlined,
  EnvironmentOutlined,
  FileDoneOutlined,
  FileTextOutlined,
  HomeOutlined,
  IdcardOutlined,
  GlobalOutlined,
  PaperClipOutlined,
  PayCircleOutlined,
  CheckCircleOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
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
import useLanguage from '@shared/i18n/useLanguage'
import HeaderBar from './HeaderBar'
import styles from '@shared/layouts/BasicLayout.module.css'

const HomePage = lazy(() => import('@/pages/HomePage'))
const SeaOrders = lazy(() => import('@/pages/sea/SeaOrders'))
const FeesPage = lazy(() => import('@/pages/FeesPage'))
const AttnPage = lazy(() => import('@/pages/AttnPage').then((m) => ({ default: m.AttnPage })))
const CostPage = lazy(() => import('@/pages/CostPage').then((m) => ({ default: m.CostPage })))
const ServicesPage = lazy(() =>
  import('@/pages/ServicesPage').then((m) => ({ default: m.ServicesPage }))
)
const BjTemplatePage = lazy(() =>
  import('@/pages/BjTemplatePage').then((m) => ({ default: m.BjTemplatePage }))
)
const CgBjTemplatePage = lazy(() =>
  import('@/pages/CgBjTemplatePage').then((m) => ({ default: m.CgBjTemplatePage }))
)
const BjQuotePage = lazy(() =>
  import('@/pages/BjQuotePage').then((m) => ({ default: m.BjQuotePage }))
)
const CgBjQuotePage = lazy(() =>
  import('@/pages/CgBjQuotePage').then((m) => ({ default: m.CgBjQuotePage }))
)
const ConsigneePage = lazy(() =>
  import('@/pages/ConsigneePage').then((m) => ({ default: m.ConsigneePage }))
)
const ResourcePage = lazy(() =>
  import('@/pages/ResourcePage').then((m) => ({ default: m.ResourcePage }))
)

const { Sider, Content } = Layout
const appsCode = 'BZSS'

type MenuNode = {
  id: number
  parentId: number
  menuCode?: string
  menuName: string
  menuUrl: string
  menuIcon: string
  children: MenuNode[]
}

const menuIcons: Record<string, ReactNode> = {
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

// 一级目录没有路由，图标名来自菜单记录。Briefcase 是管理后台沿用的旧名称。
const iconsByName: Record<string, ReactNode> = {
  HomeOutlined: <HomeOutlined />,
  AccountBookOutlined: <AccountBookOutlined />,
  AppstoreOutlined: <AppstoreOutlined />,
  BankOutlined: <BankOutlined />,
  Briefcase: <ContainerOutlined />,
  CompassOutlined: <CompassOutlined />,
  ContainerOutlined: <ContainerOutlined />,
  DollarOutlined: <DollarOutlined />,
  GlobalOutlined: <GlobalOutlined />,
  PaperClipOutlined: <PaperClipOutlined />,
  PayCircleOutlined: <PayCircleOutlined />,
  CheckCircleOutlined: <CheckCircleOutlined />,
  EnvironmentOutlined: <EnvironmentOutlined />,
  FileDoneOutlined: <FileDoneOutlined />,
  FileTextOutlined: <FileTextOutlined />,
  IdcardOutlined: <IdcardOutlined />,
  SafetyCertificateOutlined: <SafetyCertificateOutlined />,
  SettingOutlined: <SettingOutlined />,
  ShopOutlined: <ShopOutlined />,
  TagsOutlined: <TagsOutlined />,
  TeamOutlined: <TeamOutlined />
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
    (!('menuCode' in value) || typeof value.menuCode === 'string') &&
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
  const named = node.menuIcon ? iconsByName[node.menuIcon] : undefined
  if (named) return named
  const key = node.menuUrl.replace(/^\//, '')
  return menuIcons[key] ?? <AppstoreOutlined />
}

function directoryKeys(nodes: MenuNode[]): string[] {
  return nodes.flatMap((node) =>
    node.children.length ? [node.menuUrl || `dir-${node.id}`, ...directoryKeys(node.children)] : []
  )
}

function findChain(nodes: MenuNode[], pathname: string, trail: MenuNode[] = []): MenuNode[] {
  for (const node of nodes) {
    const next = [...trail, node]
    if (node.menuUrl === pathname) return next
    if (node.children.length) {
      const hit = findChain(node.children, pathname, next)
      if (hit.length) return hit
    }
  }
  return []
}

function toMenuItem(
  node: MenuNode,
  menuLabel: ReturnType<typeof useLanguage>['menuLabel']
): NonNullable<MenuProps['items']>[number] {
  const icon = iconFor(node)
  if (node.children.length) {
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

export function Shell() {
  const { rtl, t, menuLabel } = useLanguage()
  const appTitle = t('Common.Menu', 'AppTitle', '业务系统')
  const navigate = useNavigate()
  const location = useLocation()
  const content = useRef<HTMLElement>(null)
  const offsets = useRef(new Map<string, number>())
  const isMobile = useMediaQuery('(max-width: 767px)')
  // 桌面抽屉与背景单据共享滚动位置，手机独立表单从顶部开始。
  const pathname =
    !isMobile && location.state?.quoteParent ? location.state.quoteParent : location.pathname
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
  const [collapsed, setCollapsed] = useState(false)
  const [navOpen, setNavOpen] = useState(false)
  const [menus, setMenus] = useState<MenuNode[]>([])
  const [openKeys, setOpenKeys] = useState<string[]>([])
  const [popupOpenKeys, setPopupOpenKeys] = useState<string[]>([])
  const [seededMenus, setSeededMenus] = useState<MenuNode[]>([])
  const [expandedChain, setExpandedChain] = useState<MenuNode[]>([])
  const collapsedNavigation = !isMobile && collapsed
  const creatingSeaOrder = location.pathname === '/sea-orders/new'
  const menuPath = creatingSeaOrder ? '/sea-orders' : location.pathname
  const activePath = menuPath.match(/^\/(?:cg-)?bj-(?:quotes|templates)(?=\/)/)?.[0] ?? menuPath
  const chain = useMemo(() => findChain(menus, activePath), [menus, activePath])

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
        ? '采购报价管理'
        : cgTemplatePage
          ? '采购报价模板'
          : quotePage
            ? '销售报价管理'
            : templatePage
              ? '销售报价模板'
              : consigneePage
                ? '提单收件人'
                : key === 'serv-kinds'
                  ? '产品服务'
                  : (businessPage?.title ?? resource?.title)
  const current = chain.at(-1)
  const title = creatingSeaOrder
    ? t('Common.Menu', 'bzss.sea-orders.new', '新增海运订单')
    : current
      ? menuLabel(current)
      : key === 'home'
        ? t('Common.Menu', 'home', '首页')
        : key === 'serv4-item-statuses'
          ? t('Common.Menu', 'bzss.serv-statuses', fallbackTitle)
          : fallbackTitle
  useDocumentTitle(title, appTitle)
  if (!session) return <Navigate to="/login" replace />
  const navigation = (
    <Menu
      className={styles.menu}
      mode="inline"
      inlineIndent={12}
      inlineCollapsed={collapsedNavigation}
      selectedKeys={[activePath]}
      openKeys={collapsedNavigation ? popupOpenKeys : openKeys}
      onOpenChange={collapsedNavigation ? setPopupOpenKeys : setOpenKeys}
      onClick={({ key: next }) => {
        if (next.startsWith('/')) {
          setPopupOpenKeys([])
          void navigate(next)
          setNavOpen(false)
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
              <img src={mark} alt="" />
              <span>{appTitle}</span>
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
            onToggleCollapsed={() => {
              setPopupOpenKeys([])
              setCollapsed((value) => !value)
            }}
            breadcrumb={
              title
                ? [...chain.slice(0, -1).map((node) => ({ title: menuLabel(node) })), { title }]
                : undefined
            }
          />
          <Content
            ref={content}
            className={styles.content}
            data-dashboard={key === 'home' || undefined}
            onScroll={(event) => offsets.current.set(pathname, event.currentTarget.scrollTop)}
          >
            <Suspense fallback={<span role="status">正在加载…</span>}>
              {key === 'home' ? (
                <HomePage
                  name={session.nickName || session.userName}
                  mark={mark}
                  menus={menus}
                  onOpen={navigate}
                />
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
                <SeaOrders creating={creatingSeaOrder} />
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
          </Content>
        </Layout>
      </Layout>
      <Drawer
        title={appTitle}
        placement={rtl ? 'right' : 'left'}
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
