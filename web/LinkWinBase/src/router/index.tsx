import { lazy } from 'react'
import { endpointPath, featurePath, findMenu } from '@/layouts/featureMenus'
import { useApp } from '@/store/AppContext'
import { Navigate, type RouteObject } from 'react-router-dom'
import { developerPages } from './developerPages'
import { businessPages } from '@/businessPages'

const BasicLayout = lazy(() => import('@/layouts/BasicLayout'))
const Logs = lazy(() => import('@/pages/Logs'))
const Languages = lazy(() => import('@/pages/Languages'))
const Login = lazy(() => import('@/pages/Login'))
const Home = lazy(() => import('@/pages/Home'))
const Showcase = lazy(() => import('@/pages/Showcase'))
const CrudPage = lazy(() => import('@/pages/Crud'))

function DeveloperPage({ path, guide }: { path: string; guide: boolean }) {
  const { menus, menusReady } = useApp()
  if (!menusReady) return null
  return findMenu(menus, path) ? <Showcase guide={guide} /> : <Navigate to="/home" replace />
}

export const routes: RouteObject[] = [
  { path: '/login', element: <Login /> },
  {
    path: '/',
    element: <BasicLayout />,
    children: [
      { index: true, element: <Navigate to="/home" replace /> },
      { path: 'home', element: <Home /> },
      ...developerPages.map((page) => ({
        path: page.menuUrl,
        element: <DeveloperPage key={page.menuUrl} path={page.menuUrl} guide={page.guide} />
      })),
      { path: 'languages', element: <Languages /> },
      ...businessPages.map(({ path, Page }) => ({ path, element: <Page /> })),
      { path: 'lang-texts', element: <Languages maintenance /> },
      { path: 'logs/login', element: <Logs kind="login" /> },
      { path: 'logs/access', element: <Logs kind="access" /> },
      { path: 'logs/operation', element: <Logs kind="operation" /> },
      { path: 'logs/exception', element: <Logs kind="exception" /> },
      { path: 'logs/data-change', element: <Logs kind="data-change" /> },
      { path: endpointPath, element: <Navigate to={featurePath} replace /> },
      { path: '*', element: <CrudPage /> }
    ]
  }
]
