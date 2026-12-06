import { App as AntApp } from 'antd'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { Shell } from './layouts/Shell'
import { LoginPage } from './pages/LoginPage'

export function App() {
  return (
    <AntApp>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/*" element={<Shell />} />
        </Routes>
      </BrowserRouter>
    </AntApp>
  )
}
