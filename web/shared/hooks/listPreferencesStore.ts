export const LIST_PAGE_SIZE_OPTIONS = [20, 50, 100] as const

export const DEFAULT_PAGE_SIZE = 20

function appScope() {
  return typeof document !== 'undefined' && document.body?.dataset?.app
    ? document.body.dataset.app
    : 'base'
}

function columnsKey(resourceKey: string) {
  return `linkwin-list-columns:${appScope()}:${resourceKey}`
}

function pageSizeKey(resourceKey: string) {
  return `linkwin-list-pagesize:${appScope()}:${resourceKey}`
}

export function isSupportedPageSize(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 10 && value <= 200
}

/** 读取指定列表资源持久化的隐藏列键；存储不可用或内容非法时回退为空数组。 */
export function readHiddenColumns(resourceKey?: string): string[] {
  if (!resourceKey) return []
  try {
    const raw = localStorage.getItem(columnsKey(resourceKey))
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string' && item.length > 0)
  } catch {
    return []
  }
}

/** 持久化指定列表资源的隐藏列键；显示全部时清理存储键避免残留。 */
export function writeHiddenColumns(resourceKey: string, hidden: string[]) {
  try {
    if (hidden.length) localStorage.setItem(columnsKey(resourceKey), JSON.stringify(hidden))
    else localStorage.removeItem(columnsKey(resourceKey))
  } catch {
    // 浏览器禁用本地存储时仅在当前会话保持列显示状态。
  }
}

/** 读取指定列表资源持久化的每页条数；未配置或非法时返回默认值。 */
export function readPageSize(resourceKey?: string, fallback = DEFAULT_PAGE_SIZE): number {
  if (!resourceKey) return fallback
  try {
    const raw = localStorage.getItem(pageSizeKey(resourceKey))
    if (!raw) return fallback
    const value = Number(raw)
    return isSupportedPageSize(value) ? value : fallback
  } catch {
    return fallback
  }
}

/** 持久化指定列表资源的每页条数。 */
export function writePageSize(resourceKey: string | undefined, size: number) {
  if (!resourceKey || !isSupportedPageSize(size)) return
  try {
    localStorage.setItem(pageSizeKey(resourceKey), String(size))
  } catch {
    // 浏览器禁用本地存储时忽略持久化失败。
  }
}
