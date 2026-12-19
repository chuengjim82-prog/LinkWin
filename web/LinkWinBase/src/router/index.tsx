import { lazy } from 'react'
import { Navigate, type RouteObject } from 'react-router-dom'
import { useApp } from '@/store/AppContext'
import { Result } from 'antd'

const BasicLayout = lazy(() => import('@/layouts/BasicLayout'))
const Logs = lazy(() => import('@/pages/Logs'))
const Languages = lazy(() => import('@/pages/Languages'))
const Login = lazy(() => import('@/pages/Login'))
const Home = lazy(() => import('@/pages/Home'))
// 开发页可能尚未生成，不能让缺失的入口阻断整个应用的路由加载。
const loadShowcase = import.meta.env.DEV
  ? import.meta.glob<{ default: React.ComponentType }>('../pages/Showcase/index.tsx')[
      '../pages/Showcase/index.tsx'
    ]
  : undefined
const Showcase = loadShowcase ? lazy(loadShowcase) : null

function DeveloperComponents() {
  const { menus } = useApp()
  const allowed = menus.some((group) =>
    group.children.some((item) => item.id === 9_000_000_001 && item.menuUrl === '/dev/components')
  )
  if (!allowed) return <Result title={menus.length ? '无权查看组件展示' : '等待开发菜单授权'} />
  if (!Showcase) return <Result title="组件展示页面暂未就绪" />
  return <Showcase />
}
const CrudPage = lazy(() => import('@/pages/Crud'))
const FileBucketsPage = lazy(() => import('@/pages/File/BucketsPage'))
const FileAreasPage = lazy(() => import('@/pages/File/AreasPage'))
const FileFilesPage = lazy(() => import('@/pages/File/FilesPage'))

export const routes: RouteObject[] = [
  { path: '/login', element: <Login /> },
  {
    path: '/',
    element: <BasicLayout />,
    children: [
      { index: true, element: <Navigate to="/home" replace /> },
      { path: 'home', element: <Home /> },
      ...(import.meta.env.DEV
        ? [{ path: 'dev/components', element: <DeveloperComponents /> }]
        : []),
      { path: 'languages', element: <Languages /> },
      { path: 'lang-texts', element: <Languages maintenance /> },
      { path: 'file/buckets', element: <FileBucketsPage /> },
      { path: 'file/areas', element: <FileAreasPage /> },
      { path: 'file/files', element: <FileFilesPage /> },
      { path: 'logs/login', element: <Logs kind="login" /> },
      { path: 'logs/access', element: <Logs kind="access" /> },
      { path: 'logs/operation', element: <Logs kind="operation" /> },
      { path: 'logs/exception', element: <Logs kind="exception" /> },
      { path: 'logs/data-change', element: <Logs kind="data-change" /> },
      { path: '*', element: <CrudPage /> }
    ]
  }
]
