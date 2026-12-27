import type { ServiceText } from '@/i18n/serviceLanguage'
import type { Item, Kind, ServiceItem } from '@/types/Base/ServiceCatalog'
import { loadResourcePage, resourcePath } from '@/api/Common/Resource'
async function loadCatalog<T extends { id: number }>(
  path: string,
  signal: AbortSignal,
  text: ServiceText
) {
  const rows: T[] = []
  for (let page = 1; ; page++) {
    const data = await loadResourcePage<T>(
      resourcePath({ path: '/base/' + path }),
      new URLSearchParams({ page: String(page), size: '200' }),
      signal
    )
    if (!Number.isSafeInteger(data.total) || data.total < 0 || !Array.isArray(data.items)) {
      throw new Error(text('Serv3Name.InvalidList'))
    }
    rows.push(...data.items)
    if (rows.length >= data.total) {
      if (rows.length !== data.total || new Set(rows.map((row) => row.id)).size !== rows.length) {
        throw new Error(text('Serv3Name.ChangedList'))
      }
      return rows
    }
    if (!data.items.length) throw new Error(text('Serv3Name.IncompleteList'))
  }
}

export async function loadServiceCatalog(signal: AbortSignal, text: ServiceText, subtypes = false) {
  const [items, kinds] = await Promise.all([
    loadCatalog<Item>(subtypes ? 'serv2-type' : 'serv4-item', signal, text),
    loadCatalog<Kind>('serv1-kind', signal, text)
  ])
  const byId = new Map(kinds.map((kind) => [kind.id, kind]))
  const types: ServiceItem[] = items.map((item) => {
    const kind = byId.get(item.servKindId)
    return {
      ...item,
      ...(subtypes && (!kind || kind.isActived === false) ? { isActived: false } : {}),
      servKindCode: kind?.code ?? '',
      servKindDisplayName: kind?.displayName || kind?.code || text('Serv3Name.Unclassified')
    }
  })
  for (const item of types) {
    if (!byId.has(item.servKindId)) {
      const missing = { id: item.servKindId, displayName: item.servKindDisplayName, code: '' }
      kinds.push(missing)
      byId.set(missing.id, missing)
    }
  }
  return { types, kinds }
}
