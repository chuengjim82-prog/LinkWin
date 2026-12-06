import { Button, Layout, Menu, Typography } from 'antd'
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { LoginPage } from './pages/LoginPage'
import { ResourcePage } from './pages/ResourcePage'
import { findResource, resources } from './resources'
import { clearSession, readSession } from './session'

const { Header, Sider, Content } = Layout

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/*" element={<Shell />} />
    </Routes>
  )
}

function Shell() {
  const navigate = useNavigate()
  const location = useLocation()
  const session = readSession()
  if (!session) return <Navigate to="/login" replace />

  const key = location.pathname.replace(/^\//, '') || 'countries'
  const resource = findResource(key)

  return (
    <Layout className="shell">
      <Sider theme="light" width={200}>
        <Typography.Title level={5} style={{ margin: '16px' }}>
          LinkWinBzss
        </Typography.Title>
        <Menu
          mode="inline"
          selectedKeys={[resource?.key ?? 'countries']}
          items={resources.map((item) => ({ key: item.key, label: item.title }))}
          onClick={({ key: next }) => navigate(`/${next}`)}
        />
      </Sider>
      <Layout>
        <Header style={{ background: '#fff', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 12 }}>
          <span>{session.nickName || session.userName}</span>
          <Button
            onClick={() => {
              clearSession()
              navigate('/login', { replace: true })
            }}
          >
            退出
          </Button>
        </Header>
        <Content className="shell-content">
          {resource ? <ResourcePage key={resource.key} resource={resource} /> : <Navigate to="/countries" replace />}
        </Content>
      </Layout>
    </Layout>
  )
}
