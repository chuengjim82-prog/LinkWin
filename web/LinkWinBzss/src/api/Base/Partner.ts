import { api } from '@/api'
import { optionsCache } from '@/api/Common/OptionCache'
import type { Kind, Page } from '@/types/Base/Partner'
import { getQuoteText } from '@/i18n/useQuoteText'

export function loadPartnerPage(kind: Kind, params: URLSearchParams) {
  const path = '/bzss/api/base/' + kind + '?' + params.toString()
  return optionsCache.get(path, 2, async (signal) => {
    const page = await api<Page>(path, { signal })
    // 在写入缓存之前校验，失败后才能用同一关键词重新请求。
    if (
      !Array.isArray(page?.items) ||
      !Number.isSafeInteger(page.total) ||
      page.total < page.items.length ||
      page.items.some(
        (item) =>
          !Number.isSafeInteger(item?.id) ||
          item.id <= 0 ||
          typeof item.code !== 'string' ||
          typeof (item.displayName ?? item.nameCn) !== 'string'
      )
    )
      throw new Error(getQuoteText('InvalidPartner'))
    return page
  })
}
