import {
  createContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode
} from 'react'
import { message, type GetRef, type Menu, type MenuProps, type ThemeConfig } from 'antd'
import type { MenuDensity, MenuTarget } from '../components/MenuTools'
import useLanguage from '../i18n/useLanguage'

export interface SidebarNode {
  deniedActions?: string[]
  id: number
  menuCode?: string
  menuName: string
  menuUrl: string
  menuIcon?: string
  children: SidebarNode[]
}

interface SidebarOptions {
  menus: SidebarNode[]
  location: { pathname: string; search: string; hash: string }
  activePath?: string
  isMobile: boolean
  iconFor: (node: SidebarNode) => ReactNode
  onNavigate: (path: string) => void
}

export type MenuStatus = 'loading' | 'ready' | 'failed'

export const WorkspaceMenu = createContext<{
  empty?: ReactNode
  items: MenuTarget[]
  onNavigate: (item: MenuTarget) => void
}>({ items: [], onNavigate: () => undefined })

const densityKey = 'linkwin-menu-density'
const maxRecentMenus = 5
const menuThemes: Record<MenuDensity, ThemeConfig> = {
  compact: {},
  comfortable: {
    components: {
      Menu: { itemHeight: 40, itemMarginBlock: 4, iconMarginInlineEnd: 10 }
    }
  }
}

function recentStorageKey() {
  const scope =
    typeof document !== 'undefined' && document.body?.dataset?.app
      ? document.body.dataset.app
      : 'base'
  return `linkwin-recent-menus:${scope}`
}

function readRecentPaths(): string[] {
  try {
    const raw = localStorage.getItem(recentStorageKey())
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((item): item is string => typeof item === 'string' && item.startsWith('/'))
      .slice(0, maxRecentMenus)
  } catch {
    return []
  }
}

function writeRecentPaths(paths: string[]) {
  try {
    localStorage.setItem(recentStorageKey(), JSON.stringify(paths.slice(0, maxRecentMenus)))
  } catch {
    // 浏览器禁用本地存储时仅在当前会话保留最近访问记录。
  }
}

function readDensity(): MenuDensity {
  try {
    return localStorage.getItem(densityKey) === 'comfortable' ? 'comfortable' : 'compact'
  } catch {
    return 'compact'
  }
}

function directoryKey(node: SidebarNode) {
  return 'dir-' + node.id
}

function revealSelection(menu: Element | undefined) {
  menu?.querySelector('.ant-menu-item-selected')?.scrollIntoView({ block: 'nearest' })
}

function internalMenuPath(value: string) {
  if (!/^\/(?![\\/])/.test(value)) return
  try {
    // 与地址栏使用相同的编码，避免含中文的参数在跳转或刷新后匹配不到菜单。
    const url = new URL(value, window.location.href)
    if (url.origin !== window.location.origin || url.pathname.startsWith('//')) return
    return url.pathname + url.search + url.hash
  } catch {
    return
  }
}

function buildMenu(
  menus: SidebarNode[],
  menuLabel: ReturnType<typeof useLanguage>['menuLabel'],
  iconFor: SidebarOptions['iconFor']
) {
  const directories: string[] = []
  const targets: (MenuTarget & { chain: SidebarNode[] })[] = []
  function toItem(
    node: SidebarNode,
    parents: SidebarNode[]
  ): NonNullable<MenuProps['items']>[number] {
    const label = menuLabel(node)
    const icon = iconFor(node)
    const chain = [...parents, node]
    if (node.children.length) {
      const key = directoryKey(node)
      directories.push(key)
      return {
        key,
        label,
        icon,
        children: node.children.map((child) => toItem(child, chain))
      }
    }
    // 两个入口只使用当前会话菜单树中能在系统内跳转的叶子项。
    const key = 'item-' + node.id
    const path = internalMenuPath(node.menuUrl)
    if (!path) return { key, label, icon, disabled: true }
    targets.push({
      key,
      path,
      label,
      icon,
      chain,
      group: parents.map(menuLabel).join(' / ')
    })
    return { key, label, icon }
  }
  const items = menus.map((node) => toItem(node, []))
  return { items, directories, targets }
}

export default function useSidebar({
  menus,
  location,
  activePath = location.pathname,
  isMobile,
  iconFor,
  onNavigate
}: SidebarOptions) {
  const { menuLabel, ui } = useLanguage()
  const { items, directories, targets } = useMemo(
    () => buildMenu(menus, menuLabel, iconFor),
    [menus, menuLabel, iconFor]
  )
  // 同一路径可以挂在多个目录下。只在当前工作区记住选过的入口，菜单刷新后以新树为准。
  const [preferredKeys, setPreferredKeys] = useState(() => new Map<string, string>())
  function targetFor(path: string) {
    const matches = targets.filter((item) => item.path === path)
    return matches.find((item) => item.key === preferredKeys.get(path)) ?? matches[0]
  }

  // 优先匹配带查询参数的菜单，详情页和列表自身的筛选仍沿用所属菜单。
  const currentUrl = location.pathname + location.search + location.hash
  const active = targetFor(currentUrl) ?? targetFor(activePath)
  const selectedKey = active?.key
  const [density, setDensity] = useState(readDensity)
  const [recentPaths, setRecentPaths] = useState<string[]>(readRecentPaths)
  const [trackedPath, setTrackedPath] = useState<string | undefined>(undefined)
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState({ mobile: isMobile, open: false })
  const [openKeys, setOpenKeys] = useState(directories)
  // 折叠后的浮层单独管理，关闭浮层时仍保留侧栏目录的展开状态。
  const [popupKeys, setPopupKeys] = useState<string[]>([])
  const [popupRevision, setPopupRevision] = useState(0)
  const railPosition = useRef<{ scrollTop: number; focusKey: string | undefined } | null>(null)
  const [previous, setPrevious] = useState({ menus, directories, selectedKey })
  const menuRef = useRef<GetRef<typeof Menu>>(null)
  const inlineCollapsed = !isMobile && collapsed

  const visitPath = active && active.path !== '/home' ? active.path : undefined
  if (visitPath && visitPath !== trackedPath) {
    setTrackedPath(visitPath)
    if (recentPaths[0] !== visitPath) {
      setRecentPaths(
        [visitPath, ...recentPaths.filter((path) => path !== visitPath)].slice(0, maxRecentMenus)
      )
    }
  }

  useEffect(() => {
    if (recentPaths.length) writeRecentPaths(recentPaths)
  }, [recentPaths])

  if (drawer.mobile !== isMobile) {
    setDrawer({ mobile: isMobile, open: false })
    setPopupKeys([])
  }

  // 首次展开全部目录。后续只补新增目录和目标页的父级，保留用户收起的其他目录。
  if (previous.menus !== menus || previous.selectedKey !== selectedKey) {
    const known = new Set(previous.directories)
    const added = directories.filter((key) => !known.has(key))
    const parents = active?.chain.slice(0, -1).map(directoryKey) ?? []
    setOpenKeys([...new Set([...openKeys, ...added, ...parents])])
    setPrevious({ menus, directories, selectedKey })
  }

  useLayoutEffect(() => {
    if (inlineCollapsed || (isMobile && !drawer.open)) return
    const frame = requestAnimationFrame(() => revealSelection(menuRef.current?.menu?.list))
    return () => cancelAnimationFrame(frame)
  }, [inlineCollapsed, isMobile, drawer.open, previous, density])

  useLayoutEffect(() => {
    const position = railPosition.current
    railPosition.current = null
    const menu = menuRef.current?.menu
    if (!inlineCollapsed || !position || !menu) return
    menu.list.scrollTo({ top: position.scrollTop })
    // 等新菜单注册完各级路径，再把键盘焦点交回本次进入的顶级目录。
    const key = position.focusKey
    if (!key) return
    const frame = requestAnimationFrame(() => {
      if (document.activeElement === document.body) {
        menu.findItem({ key })?.focus({ preventScroll: true })
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [inlineCollapsed, popupRevision])

  function closeNavigation() {
    setDrawer({ mobile: isMobile, open: false })
  }

  function navigate({ key, path }: MenuTarget) {
    if (targetFor(path)?.key !== key) {
      setPreferredKeys((current) => new Map(current).set(path, key))
    }
    setPopupKeys([])
    closeNavigation()
    if (path !== currentUrl) onNavigate(path)
  }

  function handleSearchSelect(item: MenuTarget) {
    if (!isMobile) setCollapsed(false)
    // 搜索选中当前页面时路由不会变化，也应重新展开并定位到该菜单。
    if (active?.key === item.key) {
      const parents = active.chain.slice(0, -1).map(directoryKey)
      setOpenKeys((current) => [...new Set([...current, ...parents])])
      setPrevious({ menus, directories, selectedKey })
    }
    navigate(item)
  }

  function handleDensityChange(value: MenuDensity) {
    setDensity(value)
    try {
      localStorage.setItem(densityKey, value)
    } catch {
      void message.warning(ui('Message.MenuDensityUnsaved'))
    }
  }

  const menuProps: MenuProps = {
    items,
    mode: 'inline',
    inlineIndent: 14,
    inlineCollapsed,
    selectedKeys: selectedKey ? [selectedKey] : [],
    openKeys: inlineCollapsed ? popupKeys : openKeys,
    onOpenChange: inlineCollapsed ? setPopupKeys : setOpenKeys,
    onTransitionEnd: ({ target, propertyName }) => {
      // 目录展开前可滚动高度不足，等父级高度动画结束再定位一次。
      if (propertyName === 'height' && target instanceof HTMLElement && target.clientHeight > 0) {
        revealSelection(target)
      }
    },
    onClick: ({ key, keyPath, domEvent }) => {
      const item = targets.find((target) => target.key === key)
      if (!item) return
      // 叶子项 Enter 已完成选择，阻止冒泡后又被菜单当作展开操作。
      if (domEvent.type === 'keydown') domEvent.stopPropagation()
      if (inlineCollapsed && keyPath.length > 1) {
        // 切页时销毁这次展开的整组浮层，避免子级延迟的悬停回调重新打开孤立菜单。
        railPosition.current = {
          scrollTop: menuRef.current?.menu?.list.scrollTop ?? 0,
          focusKey: domEvent.type === 'keydown' ? keyPath.at(-1) : undefined
        }
        setPopupRevision((value) => value + 1)
      }
      navigate(item)
    }
  }

  const recentItems: MenuTarget[] = []
  const seenRecent = new Set<string>()
  for (const path of recentPaths) {
    const matched = targetFor(path)
    if (!matched || matched.path === '/home' || seenRecent.has(matched.key)) continue
    seenRecent.add(matched.key)
    recentItems.push(matched)
  }

  return {
    chain: active?.chain ?? [],
    headerProps: {
      mobile: isMobile,
      collapsed,
      navigationOpen: isMobile && drawer.open,
      onOpenNavigation: () => setDrawer({ mobile: isMobile, open: true }),
      onToggleCollapsed: () => {
        setPopupKeys([])
        setCollapsed((value) => !value)
      }
    },
    closeNavigation,
    menuProps,
    menuKey: inlineCollapsed ? 'collapsed-' + popupRevision : 'inline',
    menuRef,
    menuTheme: menuThemes[density],
    homeMenu: { items: targets, onNavigate: navigate },
    toolsProps: {
      items: targets,
      recentItems,
      density,
      onDensityChange: handleDensityChange,
      onNavigate: handleSearchSelect
    }
  }
}
