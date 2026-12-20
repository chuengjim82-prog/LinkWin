import type { ServiceText } from '@/i18n/serviceLanguage'
import { api } from '@/api'

type Page<T> = { items: T[]; total: number }
type Named = { names?: Record<string, string | null> }
export type ServiceItem = Named & {
  servKindId: number
  isActived?: boolean
  id: number
  code: string
  displayName: string
  servKindCode: string
  servKindDisplayName: string
  remark?: string
  creatorNic?: string
  updaterNic?: string
  deleterNic?: string
}
type Kind = Named & { id: number; code: string; displayName: string; isActived?: boolean }
type Item = Omit<ServiceItem, 'servKindDisplayName' | 'servKindCode'>

async function loadCatalog<T extends { id: number }>(
  path: string,
  signal: AbortSignal,
  text: ServiceText
) {
  const rows: T[] = []
  for (let page = 1; ; page++) {
    const data = await api<Page<T>>(`/bzss/api/base/${path}?page=${page}&size=200`, { signal })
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

export function typeLabel(type: ServiceItem) {
  return `${type.servKindDisplayName} / ${type.displayName}（${type.code}）`
}
