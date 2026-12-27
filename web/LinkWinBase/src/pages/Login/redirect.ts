import { loginRecovery, resolveLoginDestination } from '@/auth/recovery'
import { notifyRecoveryStorage } from '@/auth/loginRedirect'
import { businessPages } from '@/businessPages'

const pagePaths = new Set(['/home', ...businessPages.map((page) => page.path)])

export function prepareLoginDestination(userName: string) {
  const recovery = loginRecovery.read()
  notifyRecoveryStorage(recovery)
  return resolveLoginDestination(recovery.state, userName, (path) => pagePaths.has(path))
}
