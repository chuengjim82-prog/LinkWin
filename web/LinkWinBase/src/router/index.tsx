import { lazy } from 'react'
import { Navigate, type RouteObject } from 'react-router-dom'
import { useApp } from '@/store/AppContext'
import { Result } from 'antd'
import { developerPages } from './developerPages'
import { businessPages } from '@/businessPages'

const BasicLayout = lazy(() => import('@/layouts/BasicLayout'))
const Logs = lazy(() => import('@/pages/Logs'))
const Languages = lazy(() => import('@/pages/Languages'))
const Login = lazy(() => import('@/pages/Login'))
const Home = lazy(() => import('@/pages/Home'))
const Showcase = import.meta.env.DEV ? lazy(() => import('@/pages/Showcase')) : null

function DeveloperComponents({ page }: { page: (typeof developerPages)[number] }) {
  const { menus } = useApp()
  const allowed = menus.some((group) =>
    group.children.some((item) => item.menuUrl === page.menuUrl)
  )
  if (!allowed || !Showcase)
    return <Result title={menus.length ? '无权查看' + page.menuName : '等待开发菜单授权'} />
  return <Showcase key={page.menuUrl} guide={page.guide} />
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
        ? developerPages.map((page) => ({
            path: page.menuUrl,
            element: <DeveloperComponents page={page} />
          }))
        : []),
      { path: 'languages', element: <Languages /> },
      ...businessPages.map(({ path, Page }) => ({ path, element: <Page /> })),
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
