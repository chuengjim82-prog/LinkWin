import { getLanguage } from '@shared/i18n/languageStore'
import 'dayjs/locale/ar'
import 'dayjs/locale/zh-cn'
import { StrictMode } from 'react'
import { sso } from './sso'
import { message } from 'antd'

import { createRoot } from 'react-dom/client'
import { ConfigProvider } from 'antd'
import ThemeBoundary from '@shared/components/ThemeBoundary'
import { App } from './App'
import { installErrorNotice } from './errorNotice'
import '@shared/index.css'

installErrorNotice()

ConfigProvider.config({
  holderRender: (children) => <ThemeBoundary>{children}</ThemeBoundary>
})

const root = document.getElementById('root')
if (!root) throw new Error('页面缺少 root 挂载节点')

async function restore() {
  try {
    sessionStorage.removeItem('linkwin-bzss-session')
  } catch {
    /* browser storage may be disabled */
  }
  await sso.start()
}

const appRoot = createRoot(root)
void restore()
  .catch((error: unknown) => {
    message.warning(
      error instanceof Error ? error.message : getLanguage().ui('Message.RestoreFailed')
    )
  })
  .finally(() =>
    appRoot.render(
      <StrictMode>
        <ThemeBoundary>
          <App />
        </ThemeBoundary>
      </StrictMode>
    )
  )
