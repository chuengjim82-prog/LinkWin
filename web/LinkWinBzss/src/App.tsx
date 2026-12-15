import { lazy, Suspense } from 'react'
import { App as AntApp } from 'antd'
import { BrowserRouter, Route, Routes } from 'react-router-dom'

const Shell = lazy(() => import('./layouts/Shell').then((m) => ({ default: m.Shell })))
const LoginPage = lazy(() => import('./pages/LoginPage').then((m) => ({ default: m.LoginPage })))

export function App() {
  return (
    <AntApp>
      <BrowserRouter>
        <Suspense fallback={<span role="status">正在加载…</span>}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/*" element={<Shell />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AntApp>
  )
}
