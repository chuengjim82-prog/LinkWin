import { CellCopyEnabled, useCellCopy } from '../store/cellCopy'
import useWorkspaceShortcuts from '../hooks/useWorkspaceShortcuts'
import type { ReactNode, Ref, UIEventHandler } from 'react'
import { Button, ConfigProvider, Drawer, Layout, Menu, Spin } from 'antd'
import { ReloadOutlined } from '@ant-design/icons'
import useLanguage from '../i18n/useLanguage'
import MenuTools from '../components/MenuTools'
import HeaderBar, { type AccountProps } from './HeaderBar'
import type useSidebar from './useSidebar'
import { WorkspaceMenu, type MenuStatus } from './useSidebar'
import styles from './BasicLayout.module.css'

interface WorkspaceProps extends AccountProps {
  appTitle: string
  brand: ReactNode
  sidebar: ReturnType<typeof useSidebar>
  menuStatus: MenuStatus
  onRetryMenus: () => void
  trail: string[]
  children: ReactNode
  contentRef?: Ref<HTMLElement>
  onScroll?: UIEventHandler<HTMLElement>
}

export default function Workspace({
  appTitle,
  brand,
  name,
  onChangePassword,
  onLogout,
  sidebar,
  menuStatus,
  onRetryMenus,
  trail,
  children,
  contentRef,
  onScroll
}: WorkspaceProps) {
  useWorkspaceShortcuts()
  const cellCopy = useCellCopy(sidebar.account)
  const { rtl, ui } = useLanguage()
  const { headerProps, menuProps, menuRef, menuTheme, toolsProps, closeNavigation } = sidebar
  const { mobile, collapsed, navigationOpen } = headerProps
  const empty = !menuProps.items?.length && menuStatus !== 'ready' && (
    <div className={styles.feedback} role="status">
      {menuStatus === 'loading' ? (
        <Spin size="small" />
      ) : (
        <Button
          type="text"
          icon={<ReloadOutlined aria-hidden />}
          onClick={onRetryMenus}
          title={ui('Menu.Retry')}
          aria-label={ui('Menu.Retry')}
        >
          {(!collapsed || mobile) && ui('Menu.Retry')}
        </Button>
      )}
    </div>
  )
  // 折叠浮层和内联菜单分别挂载，避免退出动画抢走键盘焦点。
  const navigation = empty || (
    <ConfigProvider theme={menuTheme}>
      <Menu
        key={sidebar.menuKey}
        ref={menuRef}
        className={styles.menu ?? ''}
        data-density={toolsProps.density}
        {...menuProps}
      />
    </ConfigProvider>
  )

  return (
    <Layout className={styles.layout ?? ''}>
      {!mobile && (
        <Layout.Sider
          className={styles.sider ?? ''}
          width={200}
          collapsedWidth={52}
          collapsed={collapsed}
          trigger={null}
        >
          <div className={styles.brand}>{brand}</div>
          {navigation}
        </Layout.Sider>
      )}
      <Layout className={styles.main ?? ''}>
        <HeaderBar
          {...headerProps}
          cellCopy={cellCopy}
          brand={brand}
          name={name}
          onChangePassword={onChangePassword}
          onLogout={onLogout}
          trail={trail}
          menuTools={!mobile && <MenuTools {...toolsProps} presentation="header" />}
        />
        <Layout.Content ref={contentRef} className={styles.content ?? ''} onScroll={onScroll}>
          <WorkspaceMenu.Provider value={{ ...sidebar.homeMenu, empty }}>
            <CellCopyEnabled.Provider value={cellCopy.enabled}>{children}</CellCopyEnabled.Provider>
          </WorkspaceMenu.Provider>
        </Layout.Content>
      </Layout>
      <Drawer
        title={appTitle}
        placement={rtl ? 'right' : 'left'}
        size="min(320px, calc(100vw - 32px))"
        open={navigationOpen}
        onClose={closeNavigation}
        extra={mobile && <MenuTools {...toolsProps} />}
        classNames={{ body: styles.drawerBody ?? '' }}
        focusable={{ trap: true, focusTriggerAfterClose: true }}
      >
        {mobile && navigation}
      </Drawer>
    </Layout>
  )
}
