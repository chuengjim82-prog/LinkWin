import { PageFailure, PageLoading } from '@shared/components/PageErrorBoundary'
import { lazy, Suspense, useRef } from 'react'
import { App as AntApp } from 'antd'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { BeforeLogoutContext, type BeforeLogout } from './layouts/beforeLogout'

const Shell = lazy(() => import('./layouts/Shell').then((m) => ({ default: m.Shell })))
const LoginPage = lazy(() => import('./pages/LoginPage'))

// 保持原有路径分发，在数据路由下允许有未保存输入的页面拦截站内跳转和后退。
const router = createBrowserRouter([
  { path: '/login', element: <LoginPage />, errorElement: <PageFailure /> },
  { path: '/*', element: <Shell />, errorElement: <PageFailure /> }
])

export function App() {
  const beforeLogoutRef = useRef<BeforeLogout | null>(null)
  return (
    <AntApp>
      <Suspense fallback={<PageLoading />}>
        <BeforeLogoutContext value={beforeLogoutRef}>
          <RouterProvider router={router} />
        </BeforeLogoutContext>
      </Suspense>
    </AntApp>
  )
}
