import { api } from '@/api'
import type { ItemValues, PurchaseTemplate, PurchaseTemplateItem } from '@/types/cgBjTemplate'
import { saveBjItems } from './bjItems'

export const infoApi = '/bzss/api/finscg/bj-tpl-infos'
export const itemApi = '/bzss/api/finscg/bj-tpl-items'

export async function hasTemplateItems(id: number, signal: AbortSignal) {
  const page = await api<{ total: number }>(`${itemApi}?cgBjTplId=${id}&page=1&size=1`, { signal })
  if (!Number.isSafeInteger(page?.total) || page.total < 0) throw new Error('无法确认报价明细数量')
  return page.total > 0
}

// 列表响应还带有审计字段。整行更新时只写入更新 DTO 允许的业务字段。
export function templateInput({
  bjCode,
  bjName,
  servKindId,
  servTypeId,
  remark,
  isActived
}: Omit<PurchaseTemplate, 'id' | 'servTypeId'> & { servTypeId?: number }) {
  return {
    bjCode,
    bjName,
    servKindId,
    servTypeId: servTypeId || null,
    remark: remark?.trim() || null,
    isActived
  }
}

export function updateTemplate(id: number, input: ReturnType<typeof templateInput>) {
  return api<void>(`${infoApi}/${id}`, { method: 'PUT', body: JSON.stringify(input) })
}

function validId(id: number) {
  return Number.isSafeInteger(id) && id > 0
}

function hasText(text: string) {
  return typeof text === 'string' && !!text.trim()
}

// 单元格只修改一个值，但服务端接收完整 DTO。缺失的数值或开关会被绑定为 0 或 false。
export async function saveTemplateRow(row: PurchaseTemplate) {
  if (
    !validId(row.id) ||
    !hasText(row.bjCode) ||
    !hasText(row.bjName) ||
    !validId(row.servKindId) ||
    !(row.servTypeId === null || row.servTypeId === 0 || validId(row.servTypeId)) ||
    typeof row.isActived !== 'boolean' ||
    (row.remark != null && typeof row.remark !== 'string')
  ) {
    throw new Error('模板数据不完整，请放弃修改后重新查询')
  }
  const body = templateInput(row)
  await updateTemplate(row.id, body)
  return { ...row, ...body, servTypeId: body.servTypeId ?? 0 }
}

export async function saveTemplateItemRow(templateId: number, row: PurchaseTemplateItem) {
  if (
    !validId(row.id) ||
    !validId(templateId) ||
    row.cgBjTplId !== templateId ||
    !validId(row.servNameId) ||
    !validId(row.feeItemId) ||
    !hasText(row.unit) ||
    !Number.isInteger(row.begQty) ||
    !Number.isInteger(row.endQty) ||
    ![row.price, row.currency, row.taxRate].every(Number.isFinite) ||
    typeof row.isPayOn !== 'boolean' ||
    typeof row.withTax !== 'boolean' ||
    (row.remark != null && typeof row.remark !== 'string')
  ) {
    throw new Error('报价明细数据不完整，请放弃修改后重新打开模板')
  }
  const [updated] = await saveBjItems(itemApi, row, [templateItemInput(templateId, row)])
  return updated
}

export function templateItemInput(cgBjTplId: number, line: ItemValues) {
  return {
    cgBjTplId,
    servNameId: line.servNameId,
    feeItemId: line.feeItemId,
    unit: line.unit,
    begQty: line.begQty,
    endQty: line.endQty,
    price: line.price,
    currency: line.currency,
    isPayOn: line.isPayOn,
    withTax: line.withTax,
    taxRate: line.taxRate,
    remark: line.remark?.trim() || undefined
  }
}
