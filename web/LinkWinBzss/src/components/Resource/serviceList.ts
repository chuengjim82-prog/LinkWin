type Row = { id: number; sortIndex?: unknown }
type Page<T> = { items: T[]; total: number }

// 与服务端一致，空排序值在前，同序按主键排列。
export function serviceOrder(a: Row, b: Row) {
  return Number(a.sortIndex ?? -Infinity) - Number(b.sortIndex ?? -Infinity) || a.id - b.id
}

// 搜索匹配或跨页位置无法在本地判断时，由调用方静默同步当前页。
export function servicePageAfterSave<T extends Row>(
  data: Page<T>,
  query: { keyword: string; size: number },
  editing: T | null,
  row: T
): Page<T> | undefined {
  if (query.keyword.trim() || !Number.isSafeInteger(row.id) || row.id <= 0) return
  const complete = data.total === data.items.length
  if (editing) {
    if (!complete && editing.sortIndex !== row.sortIndex) return
    const items = data.items.map((item) => (item.id === row.id ? row : item))
    if (editing.sortIndex !== row.sortIndex) items.sort(serviceOrder)
    return { items, total: data.total }
  }
  if (!complete || data.total >= query.size || data.items.some((item) => item.id === row.id)) return
  return { items: [...data.items, row].sort(serviceOrder), total: data.total + 1 }
}
