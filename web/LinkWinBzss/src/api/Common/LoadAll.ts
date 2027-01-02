import { getLanguage } from '@shared/i18n/languageStore'
import { api } from '@/api'
import { optionsCache } from '@/api/Common/OptionCache'

async function fetchPages<T>(
  path: string,
  extra: Record<string, string> | undefined,
  signal: AbortSignal | undefined
) {
  const rows: T[] = []
  let total: number | undefined
  for (let page = 1; ; page++) {
    const params = new URLSearchParams({ page: String(page), size: '200', ...extra })
    const data = await api<{ items: T[]; total: number }>(path + '?' + params.toString(), {
      signal
    })
    if (
      !Array.isArray(data?.items) ||
      data.items.some((row) => row == null) ||
      !Number.isSafeInteger(data.total) ||
      data.total < 0
    )
      throw new Error(getLanguage().ui('Message.PageInvalid'))
    total ??= data.total
    if (total !== data.total) throw new Error(getLanguage().ui('Message.PageChanged'))
    rows.push(...data.items)
    if (rows.length === total) return rows
    if (!data.items.length || rows.length > total)
      throw new Error(getLanguage().ui('Message.PageIncomplete'))
  }
}

export function loadAll<T>(path: string, extra?: Record<string, string>, signal?: AbortSignal) {
  // 单据明细必须实时读取，不进入字典缓存。
  if (extra) return fetchPages<T>(path, extra, signal)
  const minutes = path.endsWith('/basc/currency') ? 30 : path.endsWith('/bj-tpl-info') ? 2 : 10
  return optionsCache.get(path, minutes, (sharedSignal) =>
    fetchPages<T>(path, undefined, sharedSignal)
  )
}
