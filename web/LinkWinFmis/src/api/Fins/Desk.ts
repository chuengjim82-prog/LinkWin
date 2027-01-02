import { api } from '@/api'
import type { Choice, Command } from '@/types/Fins/Desk'
export function deskPath(path: string) {
  return '/fmis/api' + path
}
export function choices(path: string, signal: AbortSignal) {
  return api<Choice[]>(path + '/choices', { signal })
}
export function execute(path: string, action: string, requestId: string, data: Command) {
  return api<number>(path + '/' + action.toLowerCase(), {
    method: 'POST',
    body: JSON.stringify({ ...data, requestId })
  })
}
