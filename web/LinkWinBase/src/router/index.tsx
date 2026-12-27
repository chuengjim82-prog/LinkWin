import { lazy } from 'react'
import { endpointPath, featurePath, findMenu } from '@/layouts/featureMenus'
import { useApp } from '@/store/AppContext'
import { Navigate, type RouteObject } from 'react-router-dom'
import { developerPages } from './developerPages'
import { businessPages } from '@/businessPages'

const BasicLayout = lazy(() => import('@/layouts/BasicLayout'))
const Login = lazy(() => import('@/pages/Login'))
const Home = lazy(() => import('@/pages/Home'))
const Showcase = lazy(() => import('@/pages/Showcase'))
const NotFound = lazy(() => import('./NotFound'))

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
      ...businessPages.map(({ path, Page }) => ({ path, element: <Page /> })),
      { path: endpointPath, element: <Navigate to={featurePath} replace /> },
      { path: '*', element: <NotFound /> }
    ]
  }
]
