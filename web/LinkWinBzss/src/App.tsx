import { lazy, Suspense, useRef } from 'react'
import { App as AntApp } from 'antd'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { BeforeLogoutContext, type BeforeLogout } from './layouts/beforeLogout'

const Shell = lazy(() => import('./layouts/Shell').then((m) => ({ default: m.Shell })))
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })))

// 保持原有路径分发，在数据路由下允许有未保存输入的页面拦截站内跳转和后退。
const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  { path: '/*', element: <Shell /> }
])

export function App() {
  const beforeLogoutRef = useRef<BeforeLogout | null>(null)
  return (
    <AntApp>
      <Suspense fallback={<span role="status">正在加载…</span>}>
        <BeforeLogoutContext value={beforeLogoutRef}>
          <RouterProvider router={router} />
        </BeforeLogoutContext>
      </Suspense>
    </AntApp>
  )
}
