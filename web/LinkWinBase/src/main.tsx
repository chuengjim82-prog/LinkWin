import { getLanguage } from '@shared/i18n/useLanguage'
import 'dayjs/locale/ar'
import 'dayjs/locale/zh-cn'
import { StrictMode } from 'react'
import { sessionLanguage } from '@shared/sso'
import { sso } from './sso'
import { message } from 'antd'
import { initializeSession, saveSession, SESSION_KEY, TOKEN_KEY, ACCOUNT_KEY } from './auth/session'
import { createRoot } from 'react-dom/client'
import App from './App'
import { installErrorNotice } from './feedback/errorNotice'
import '@shared/index.css'

installErrorNotice()

const root = document.getElementById('root')
if (!root) throw new Error('页面缺少 root 挂载节点')

async function restore() {
  try {
    for (const key of [SESSION_KEY, TOKEN_KEY, ACCOUNT_KEY]) localStorage.removeItem(key)
  } catch {
    /* browser storage may be disabled */
  }
  const session = await initializeSession()
  const login = await sso.start()
  if (login)
    await saveSession(
      { userName: login.userName, nickName: login.nickName, ...sessionLanguage(login) },
      login.token,
      session
    )
}

const appRoot = createRoot(root)
void restore()
  .catch((error: unknown) => {
    message.warning(
      error instanceof Error ? error.message : getLanguage().reference.text('Login.Restore')
    )
  })
  .finally(() =>
    appRoot.render(
      <StrictMode>
        <App />
      </StrictMode>
    )
  )
