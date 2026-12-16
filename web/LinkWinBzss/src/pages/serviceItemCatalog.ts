import { api } from '@/api'

type Page<T> = { items: T[]; total: number }
export type ServiceItem = {
  servKindId: number
  id: number
  code: string
  nameEn: string
  nameCn: string
  servKindCode: string
  servKindNameEn: string
  servKindNameCn: string
  remark?: string
  creatorNic?: string
  updaterNic?: string
  deleterNic?: string
}
type Kind = { id: number; code: string; nameCn: string; nameEn: string }
type Item = Omit<ServiceItem, 'servKindNameCn' | 'servKindNameEn' | 'servKindCode'>

async function loadCatalog<T extends { id: number }>(path: string, signal: AbortSignal) {
  const rows: T[] = []
  for (let page = 1; ; page++) {
    const data = await api<Page<T>>(`/bzss/api/base/${path}?page=${page}&size=200`, { signal })
    if (!Number.isSafeInteger(data.total) || data.total < 0 || !Array.isArray(data.items)) {
      throw new Error('服务目录格式不正确')
    }
    rows.push(...data.items)
    if (rows.length >= data.total) {
      if (rows.length !== data.total || new Set(rows.map((row) => row.id)).size !== rows.length) {
        throw new Error('服务目录已发生变化，请重新加载')
      }
      return rows
    }
    if (!data.items.length) throw new Error('服务目录不完整')
  }
}

export async function loadTypes(signal: AbortSignal): Promise<ServiceItem[]> {
  const [items, kinds] = await Promise.all([
    loadCatalog<Item>('serv4-item', signal),
    loadCatalog<Kind>('serv1-kind', signal)
  ])
  const byId = new Map(kinds.map((kind) => [kind.id, kind]))
  return items.map((item) => {
    const kind = byId.get(item.servKindId)
    return {
      ...item,
      servKindCode: kind?.code ?? '',
      servKindNameEn: kind?.nameEn ?? '',
      servKindNameCn: kind?.nameCn || kind?.code || '未分类'
    }
  })
}

export function filterTypes(types: ServiceItem[], keyword: string) {
  if (!keyword) return types
  const text = keyword.toLowerCase()
  return types.filter((type) =>
    [
      type.nameCn,
      type.nameEn,
      type.code,
      type.servKindNameCn,
      type.servKindNameEn,
      type.servKindCode,
      type.remark,
      type.creatorNic,
      type.updaterNic,
      type.deleterNic
    ].some((value) => value?.toLowerCase().includes(text))
  )
}

export function typeLabel(type: ServiceItem) {
  return `${type.servKindNameCn} / ${type.nameCn}（${type.code}）`
}

