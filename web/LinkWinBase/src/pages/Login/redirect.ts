import { getLanguage } from '@shared/i18n/useLanguage'
import { message } from 'antd'
import { loginRecovery, resolveLoginDestination } from '@/auth/recovery'
import { notifyRecoveryStorage } from '@/auth/loginRedirect'
import { businessPages } from '@/businessPages'

const pagePaths = new Set(['/home', ...businessPages.map((page) => page.path)])

export async function prepareLoginDestination(userName: string, isCurrentSession: () => boolean) {
  const recovery = loginRecovery.read()
  notifyRecoveryStorage(recovery)
  const destination = resolveLoginDestination(recovery.state, userName, () => true)
  const [pathname] = destination.target.split(/[?#]/, 1)
  if (destination.unavailable || (pathname && pagePaths.has(pathname))) return destination

  try {
    // 独立页面已在路由清单中注册，仅剩的候选地址才需要查询旧版 CRUD 资源。
    const { findResource } = await import('@/resources')
    return resolveLoginDestination(recovery.state, userName, (path) => !!findResource(path))
  } catch (error) {
    // 模块加载失败不代表原页面不存在；保留恢复记录供重试。
    if (isCurrentSession()) message.error(getLanguage().reference.text('Login.RetryLoad'))
    throw error
  }
}
