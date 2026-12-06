import { useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Drawer, Layout, Menu } from 'antd'
import {
  AppstoreOutlined,
  DollarOutlined,
  GlobalOutlined,
  SettingOutlined,
  TagsOutlined
} from '@ant-design/icons'
import useMediaQuery from '@/components/useMediaQuery'
import mark from '@/assets/lw-mark.png'
import { ResourcePage } from '@/pages/ResourcePage'
import { findResource, resources } from '@/resources'
import { readSession } from '@/session'
import HeaderBar from './HeaderBar'
import styles from './Shell.module.css'

const { Sider, Content } = Layout

const menuIcons: Record<string, ReactNode> = {
  countries: <GlobalOutlined />,
  currencies: <DollarOutlined />,
  'option-types': <AppstoreOutlined />,
  'option-items': <TagsOutlined />,
  parameters: <SettingOutlined />
}

export function Shell() {
  const navigate = useNavigate()
  const location = useLocation()
  const session = readSession()
  const [collapsed, setCollapsed] = useState(false)
  const isMobile = useMediaQuery('(max-width: 767px)')
  const [navOpen, setNavOpen] = useState(false)
  if (!session) return <Navigate to="/login" replace />

  const key = location.pathname.replace(/^\//, '')
  const resource = findResource(key)
  const navigation = (
    <Menu
      className={styles.menu}
      mode="inline"
      inlineIndent={12}
      inlineCollapsed={!isMobile && collapsed}
      selectedKeys={[resource ? `/${resource.key}` : '']}
      onClick={({ key: next }) => {
        if (next.startsWith('/')) {
          void navigate(next)
          setNavOpen(false)
        }
      }}
      items={resources.map((item) => ({
        key: `/${item.key}`,
        icon: menuIcons[item.key],
        label: item.title
      }))}
    />
  )

  return (
    <Layout className={styles.layout}>
      <Layout className={styles.body}>
        {!isMobile && (
          <Sider className={styles.sider} width={220} collapsedWidth={56} collapsed={collapsed} trigger={null}>
            <Link className={styles.siderBrand} to="/countries" aria-label={collapsed ? '业务系统' : undefined}>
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
              <Navigate to="/countries" replace />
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
