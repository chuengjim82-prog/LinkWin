import { api, ApiError } from '@/api'
import { isSeaRow } from '@/types/seaOrder'
import type { Detail, Options, SeaSearch, SeaSearchResult, StatusDef } from '@/types/seaOrder'
import type { OrderStatus } from '@/types/orderStatus'
import { loadAll } from './loadAll'
import { statusPath } from './serv5Status'

export const root = '/bzss/api/order/sea-order'

export function post<T>(name: string, data: object, signal?: AbortSignal) {
  return api<T>(root + '/' + name, { method: 'POST', body: JSON.stringify(data), signal })
}

function validId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}

// 发布期间旧版 options 可能只有状态 ID。用同一批海运状态的主键还原父级，保留服务限制和译文。
async function resolveParents(rows: StatusDef[], signal: AbortSignal) {
  const parents = new Map<number, number>()
  for (const row of rows) {
    if (row.StatusLevel === 1 && row.Id) parents.set(row.Id, row.Statusi)
  }
  if (!parents.size) return rows
  const missing = rows.some(
    (s) => s.StatusLevel === 2 && s.Id && !s.ParentStatus && s.ParentId == null && !s.Parts
  )
  const definitions = new Map<number, OrderStatus>()
  if (missing) {
    try {
      for (const item of await loadAll<OrderStatus>(statusPath, {}, signal)) {
        definitions.set(item.id, item)
      }
    } catch (error) {
      if (signal.aborted || (error instanceof ApiError && error.status === 401)) throw error
      // 无状态管理权限时仍可使用海运接口返回的选项。
    }
  }
  return rows.map((s) => {
    if (s.StatusLevel !== 2 || s.ParentStatus || !s.Id) return s
    const item = definitions.get(s.Id)
    const parentId =
      s.ParentId ?? (item?.statusLevel === 2 && item.statusi === s.Statusi ? item.parentId : 0)
    const parent = parentId && parents.get(parentId)
    return parent ? { ...s, ParentStatus: parent } : s
  })
}

export async function loadSeaOptions(signal: AbortSignal) {
  const data = await api<Options>(root + '/options', { cache: 'no-store', signal })
  const lists = [
    data?.customers,
    data?.ports,
    data?.types,
    data?.products,
    data?.consignees,
    data?.suppliers,
    data?.custAgents,
    data?.carriers,
    data?.fees
  ]
  // 兼容旧服务缺少可选集合、收货主体以字符串返回编号的情况。
  if (
    !data ||
    !lists.every(
      (rows) =>
        rows === undefined ||
        (Array.isArray(rows) &&
          rows.every(
            (row) =>
              isSeaRow(row) &&
              (validId(row.Id) || (typeof row.Id === 'string' && validId(Number(row.Id))))
          ))
    ) ||
    (Array.isArray(data.statuses) &&
      !data.statuses.every(
        (row) =>
          isSeaRow(row) &&
          Number.isInteger(row.Statusi) &&
          Number.isInteger(row.StatusLevel) &&
          Number.isInteger(row.ObjectType)
      ))
  )
    throw new Error('海运订单选项数据格式不正确')
  if (Array.isArray(data.statuses)) data.statuses = await resolveParents(data.statuses, signal)
  return data
}

export async function loadSeaOrder(id: number, signal?: AbortSignal) {
  const data = await api<Detail>(root + '/' + id, { cache: 'no-store', signal })
  if (
    !isSeaRow(data?.header) ||
    data.header.Id !== id ||
    (data.bill != null && !isSeaRow(data.bill)) ||
    (data.invoice != null && !isSeaRow(data.invoice)) ||
    ![
      data.boxes,
      data.goods,
      data.files,
      data.parts,
      data.costs,
      data.documents,
      data.events,
      data.fees
    ].every((rows) => Array.isArray(rows) && rows.every(isSeaRow))
  )
    throw new Error('订单详情与当前订单不匹配或数据不完整，请重新读取。')
  return data
}

export async function searchSeaOrders(query: SeaSearch, signal: AbortSignal) {
  const result = await post<SeaSearchResult>('search', query, signal)
  if (
    !Array.isArray(result?.items) ||
    !Number.isSafeInteger(result.total) ||
    result.total < 0 ||
    ![result.primary, result.stages, result.counts].every(
      (group) =>
        Array.isArray(group) &&
        group.every(
          (entry) => Number.isInteger(entry?.Code) && Number.isInteger(entry.Qty) && entry.Qty >= 0
        )
    )
  )
    throw new Error('海运订单列表数据格式不正确')

  const keys = new Set<number>()
  const items = result.items.map((row) => {
    const id = query.scope === 'container' ? row?.ContainerId : row?.OrderId
    if (!isSeaRow(row) || !validId(id) || !validId(row.OrderId)) {
      throw new Error('海运订单记录缺少有效的订单或货柜编号')
    }
    if (keys.has(id)) throw new Error('列表中存在重复的订单或货柜记录，请重新查询。')
    keys.add(id)
    return { ...row, id }
  })
  return { ...result, items }
}
