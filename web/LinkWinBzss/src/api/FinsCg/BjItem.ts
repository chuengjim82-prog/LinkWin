import { getQuoteText } from '@/i18n/useQuoteText'
import { api } from '@/api'
import type { ItemValues } from '@/types/Common/BjItem'
import { loadAll } from '@/api/Common/LoadAll'
import { createBjItems, saveBjItems } from '@/api/Common/BjItem'

type ParentKey = 'cgBjTplId' | 'cgBjInfoId'
type PurchaseItem<K extends ParentKey> = ItemValues & { id: number } & Record<K, number>

export function uniqueRowIds(rows: { id: number }[]) {
  return (
    rows.every((row) => validId(row?.id)) && new Set(rows.map((row) => row.id)).size === rows.length
  )
}

export async function loadPurchaseItems<K extends ParentKey>(
  path: string,
  parent: K,
  id: number,
  signal?: AbortSignal
) {
  const rows = await loadAll<PurchaseItem<K>>(path, { [parent]: String(id) }, signal)
  // 不让错误归属或重号的明细进入表格，删除接口只接收明细主键。
  if (!uniqueRowIds(rows) || rows.some((row) => row[parent] !== id))
    throw new Error(getQuoteText('InvalidItemId'))
  return rows
}

export async function savePurchaseItems<K extends ParentKey>(
  path: string,
  parent: K,
  id: number,
  current: PurchaseItem<K>[],
  editing: PurchaseItem<K> | undefined,
  rows: Omit<PurchaseItem<K>, 'id'>[]
) {
  if (editing) {
    const [updated] = await saveBjItems(path, editing, rows)
    return current.map((item) => (item.id === editing.id ? updated : item))
  }
  const batch = await createBjItems<PurchaseItem<K>>(path, rows)
  if (
    Array.isArray(batch) &&
    batch.length === rows.length &&
    uniqueRowIds([...current, ...batch]) &&
    batch.every((row) => row[parent] === id)
  )
    return [...batch.sort((a, b) => b.id - a.id), ...current]

  // POST 已成功。返回的主键或归属异常时只回读，不让用户误以为失败而重复添加。
  return loadPurchaseItems(path, parent, id).catch(() => null)
}

export async function hasPurchaseItems(
  path: string,
  parent: ParentKey,
  id: number,
  signal: AbortSignal
) {
  const page = await api<{ total: number; items: unknown[] }>(
    `${path}?${parent}=${id}&page=1&size=1`,
    { signal }
  )
  if (
    !Array.isArray(page?.items) ||
    !Number.isSafeInteger(page.total) ||
    page.total < page.items.length ||
    (page.total > 0 && !page.items.length)
  )
    throw new Error(getQuoteText('InvalidCount'))
  return page.total > 0
}

export function validId(id: unknown): id is number {
  return typeof id === 'number' && Number.isSafeInteger(id) && id > 0
}

export function validServiceType(value: unknown) {
  return value === null || value === 0 || validId(value)
}

export function hasText(text: string) {
  return typeof text === 'string' && !!text.trim()
}

// 模板和报价单只差所属单据字段。先核对父级及完整行，避免缺失的值写成 0 或 false。
export function checkItem(parentId: number, ownerId: number, row: ItemValues & { id: number }) {
  if (
    !validId(row.id) ||
    !validId(parentId) ||
    ownerId !== parentId ||
    !validId(row.feeItemId) ||
    !hasText(row.unit) ||
    row.unit.length > 50 ||
    ![1, 2].includes(row.recMethod) ||
    ![1, 2, 3, 4].includes(row.priceMode) ||
    !Array.isArray(row.tiers) ||
    (row.priceMode === 4 && !row.routes?.length) ||
    typeof row.currency !== 'string' ||
    ![row.price, row.taxRate].every(Number.isFinite) ||
    typeof row.withTax !== 'boolean' ||
    (row.remark != null && (typeof row.remark !== 'string' || row.remark.length > 255))
  ) {
    throw new Error(getQuoteText('InvalidItems'))
  }
}

// 只有用户改过的备注才按表单约定去除首尾空白。
export function remarkInput(value?: string | null, previous?: string | null) {
  return (value === previous ? value : value?.trim()) || null
}

export function itemInput(line: ItemValues, previous?: ItemValues) {
  return {
    feeItemId: line.feeItemId,
    unit: line.unit,
    recMethod: line.recMethod,
    priceMode: line.priceMode,
    tiers: line.tiers,
    routes: line.routes ?? [],
    price: line.price,
    currency: line.currency,
    withTax: line.withTax,
    taxRate: line.taxRate,
    remark: remarkInput(line.remark, previous?.remark) ?? undefined
  }
}
