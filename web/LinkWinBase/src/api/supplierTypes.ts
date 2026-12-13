import { apiGet } from './request'

const codeLimit = 50

export interface SupplierTypeItem {
  id: number
  itemCode: string
  itemName: string
}

interface NamedType {
  id: number
  code: string
  name: string
}

function gatewayOrigin() {
  return (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '')
}

function readType(value: unknown): NamedType | null {
  if (!value || typeof value !== 'object') return null
  if (!('id' in value) || typeof value.id !== 'number' || !Number.isSafeInteger(value.id)) return null
  if (!('code' in value) || typeof value.code !== 'string') return null
  if (!('name' in value) || typeof value.name !== 'string') return null
  return { id: value.id, code: value.code, name: value.name }
}

function readItem(value: unknown): SupplierTypeItem | null {
  if (!value || typeof value !== 'object') return null
  if (!('id' in value) || typeof value.id !== 'number' || !Number.isSafeInteger(value.id)) return null
  if (!('itemCode' in value) || typeof value.itemCode !== 'string') return null
  if (!('itemName' in value) || typeof value.itemName !== 'string') return null
  return { id: value.id, itemCode: value.itemCode, itemName: value.itemName }
}

function readPage<T>(data: unknown, read: (value: unknown) => T | null) {
  if (
    !data ||
    typeof data !== 'object' ||
    !('total' in data) ||
    typeof data.total !== 'number' ||
    !Number.isSafeInteger(data.total) ||
    data.total < 0 ||
    !('items' in data) ||
    !Array.isArray(data.items)
  ) {
    throw new Error('供应商类型列表格式不正确')
  }
  const items: T[] = []
  for (const value of data.items) {
    const item = read(value)
    if (!item) throw new Error('供应商类型列表格式不正确')
    items.push(item)
  }
  return { total: data.total, items }
}

async function loadAll<T>(path: string, read: (value: unknown) => T | null, idOf: (item: T) => number) {
  const rows: T[] = []
  for (let page = 1; ; page++) {
    const separator = path.includes('?') ? '&' : '?'
    const data = await apiGet<unknown>(
      `${gatewayOrigin()}/bzss/api${path}${separator}page=${page}&size=200`
    )
    const parsed = readPage(data, read)
    rows.push(...parsed.items)
    if (rows.length >= parsed.total) {
      if (rows.length !== parsed.total || new Set(rows.map(idOf)).size !== rows.length) {
        throw new Error('供应商类型已发生变化，请重新打开')
      }
      return rows
    }
    if (!parsed.items.length) throw new Error('供应商类型列表不完整')
  }
}

/** 选项类型 SuppType（供应商类型）下的选项项目，按服务端排序返回。 */
export async function loadSupplierTypeItems() {
  const types = await loadAll('/basc/option-types', readType, (item) => item.id)
  const type =
    types.find((item) => item.code === 'SuppType') ??
    types.find((item) => item.name === '供应商类型')
  if (!type) return []
  const items = await loadAll(
    `/basc/option-items?typeId=${type.id}`,
    readItem,
    (item) => item.id
  )
  const codes = new Set<string>()
  return items.filter((item) => {
    const code = item.itemCode.trim()
    if (!code || code.length > codeLimit || codes.has(code)) return false
    codes.add(code)
    return true
  })
}
