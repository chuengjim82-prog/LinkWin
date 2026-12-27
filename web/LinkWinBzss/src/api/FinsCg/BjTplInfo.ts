import { getQuoteText } from '@/i18n/useQuoteText'
import { api } from '@/api'
import type { ItemValues } from '@/types/Common/BjItem'
import {
  checkItem,
  hasPurchaseItems,
  hasText,
  itemInput,
  remarkInput,
  validId,
  validServiceType
} from '@/api/FinsCg/BjItem'
import type { PurchaseTemplate, PurchaseTemplateItem } from '@/types/FinsCg/BjTplInfo'
import { saveBjItems } from '@/api/Common/BjItem'

export const infoApi = '/bzss/api/finscg/bj-tpl-info'
export const itemApi = '/bzss/api/finscg/bj-tpl-item'

export function hasTemplateItems(id: number, signal: AbortSignal) {
  return hasPurchaseItems(itemApi, 'cgBjTplId', id, signal)
}

// 列表响应还带有审计字段。整行更新时只写入更新 DTO 允许的业务字段。
export function templateInput(
  {
    bjCode,
    bjName,
    servKindId,
    servTypeId,
    servNameId,
    remark,
    isActived
  }: Omit<PurchaseTemplate, 'id' | 'servTypeId'> & { servTypeId?: number },
  previous?: Pick<PurchaseTemplate, 'remark'>
) {
  return {
    bjCode,
    bjName,
    servKindId,
    servNameId,
    servTypeId: servTypeId || null,
    remark: remarkInput(remark, previous?.remark),
    isActived
  }
}

export function updateTemplate(id: number, input: ReturnType<typeof templateInput>) {
  return api<void>(`${infoApi}/${id}`, { method: 'PUT', body: JSON.stringify(input) })
}

// 单元格只修改一个值，但服务端接收完整 DTO。缺失的数值或开关会被绑定为 0 或 false。
export async function saveTemplateRow(row: PurchaseTemplate, original: PurchaseTemplate) {
  if (!validId(row.servNameId)) throw new Error(getQuoteText('ServiceRequired'))
  if (
    !validId(row.id) ||
    !hasText(row.bjCode) ||
    !hasText(row.bjName) ||
    !validId(row.servKindId) ||
    !validServiceType(row.servTypeId) ||
    typeof row.isActived !== 'boolean' ||
    (row.remark != null && typeof row.remark !== 'string')
  ) {
    throw new Error(getQuoteText('InvalidTemplate'))
  }
  const body = templateInput(row, original)
  await updateTemplate(row.id, body)
  return { ...row, ...body, servTypeId: body.servTypeId ?? 0 }
}

export async function saveTemplateItemRow(
  templateId: number,
  row: PurchaseTemplateItem,
  original: PurchaseTemplateItem
) {
  checkItem(templateId, row.cgBjTplId, row)
  const [updated] = await saveBjItems(itemApi, row, [templateItemInput(templateId, row, original)])
  return updated
}

export function templateItemInput(cgBjTplId: number, line: ItemValues, previous?: ItemValues) {
  return { cgBjTplId, ...itemInput(line, previous) }
}

export const loadParent = (id: number, signal?: AbortSignal) =>
  api<PurchaseTemplate>(infoApi + '/' + id, { signal })
export const createParent = (body: ReturnType<typeof templateInput>) =>
  api<number>(infoApi, { method: 'POST', body: JSON.stringify(body) })
export const removeLine = (id: number) => api<void>(itemApi + '/' + id, { method: 'DELETE' })
