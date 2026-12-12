import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ConfigProvider } from 'antd'
import ThemeBoundary from '@/components/ThemeBoundary'
import { App } from './App'
import { installErrorNotice } from './errorNotice'
import './styles.css'

installErrorNotice()

ConfigProvider.config({
  holderRender: (children) => <ThemeBoundary>{children}</ThemeBoundary>
})

const root = document.getElementById('root')
if (!root) throw new Error('页面缺少 root 挂载节点')

createRoot(root).render(
  <StrictMode>
    <ThemeBoundary>
      <App />
    </ThemeBoundary>
  </StrictMode>
)
