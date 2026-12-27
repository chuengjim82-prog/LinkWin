import { actionLabel } from '@/i18n/seaFields'
import { seaText } from '@/i18n/seaText'
import type { Detail, Options, Row, StatusDef, Value } from '@/types/Order/SeaOrder'

export type { Detail, Options, Row, StatusDef, Value } from '@/types/Order/SeaOrder'
export { post, root } from '@/api/Order/SeaOrder'

export function attachmentName(row?: Row) {
  return String(row?.AttnName || row?.AttnType || '')
}

export function needsAudit(row: Row) {
  return row.NeAudit === true || row.NeAudit === 1
}

export function isNeedful(row: Row) {
  return row.IsNeedful === true || row.IsNeedful === 1
}

export function requiredAttachments(files: Row[]) {
  return files.filter((row) => needsAudit(row) && isNeedful(row) && row.ContainerId == null)
}

export function missingRequiredAttachments(files: Row[]) {
  const required = requiredAttachments(files)
  const available = new Set(
    required
      .filter(
        (row) =>
          row.IsUpload && Number(row.FormFileId) > 0 && (!row.IsAudit || row.AuditResult === 1)
      )
      .map((row) => row.ServItemAttnId ?? row.Id)
  )
  return [
    ...new Set(
      required.filter((row) => !available.has(row.ServItemAttnId ?? row.Id)).map(attachmentName)
    )
  ]
}

// 列表保留数据库的空 Status1，详情和命令按 0 读取。用原始管理状态判断编辑权限。
export function canEditOrder(status: Value, stage: Value) {
  return (
    status === 1 ||
    status === 10 ||
    status === 40 ||
    (status === 30 && (stage === 0 || stage === null))
  )
}

// 当前待审核，以及原流程的委托审核、资料审核。
export function isOrderReview(header: Row) {
  const status = Number(header.Statusi)
  return status === 2 || status === 20 || (status === 30 && Number(header.Status1) === 10)
}

export function statusField(s: StatusDef) {
  if (s.StatusLevel === 1) return 'OrderStatus'
  if (s.StatusLevel === 2 && s.ObjectType === 1) return 'OrderStage'
  if (s.StatusLevel === 2 && s.ObjectType === 2) return 'ContainerStatus'
}

export function statusDef(o: Options, field: string, code: number, typeId?: Value) {
  if (o.statuses?.some((s) => s.ParentStatus)) {
    const rows = o.statuses.filter(
      (s) =>
        s.Statusi === code &&
        (field === 'OrderStage' ? s.StatusLevel === 2 : statusField(s) === field)
    )
    return rows.find((s) => s.ServTypeId === typeId) ?? rows.find((s) => !s.ServTypeId)
  }
  if (field === 'OrderStatus' && code === 40) code = 99
  if (field === 'OrderStage' && code === 40) code = 30
  if (field === 'ContainerStatus' && code === 25) code = 20
  if (field === 'ContainerStatus' && [40, 50].includes(code)) code = 30
  const matches = o.statuses?.filter((s) => statusField(s) === field && s.Statusi === code) ?? []
  if (field === 'OrderStatus' && matches.some((s) => s.ObjectType === 1)) {
    return (
      matches.find((s) => s.ObjectType === 1 && s.ServTypeId === typeId) ??
      matches.find((s) => s.ObjectType === 1 && !s.ServTypeId)
    )
  }
  return (
    matches.find((s) => s.ServTypeId === typeId) ??
    matches.find((s) => !s.ServTypeId) ??
    (typeId == null || typeId === 0 ? matches[0] : undefined)
  )
}

export function statusName(o: Options, field: string, code: number, typeId?: Value) {
  const def = statusDef(o, field, code, typeId)
  return def?.DisplayName || def?.Code || (def ? String(def.Statusi) : '—')
}

export function parentStatus(s: StatusDef) {
  if (s.ParentStatus) return s.ParentStatus
  if (s.ObjectType === 2) return [70, 90].includes(s.Statusi) ? 90 : 30
  switch (s.Statusi) {
    case 0:
      return 10
    case 10:
      return 20
    case 90:
      return 90
    case 99:
      return 99
    default:
      return 30
  }
}

function partCodes(parts: Value) {
  return String(parts ?? '')
    .split(',')
    .map((code) => code.trim())
    .filter(Boolean)
}

export function statusTabs(o: Options, filters: { servTypeId?: number; servNameId?: number }) {
  const product = o.products.find((p) => p.Id === filters.servNameId)
  const selected = new Set(partCodes(product?.Parts ?? null))
  const itemIds = new Set(partCodes(product?.PartIds ?? null).map(Number))
  const tabs = new Map<string, StatusDef>()
  for (const s of o.statuses ?? []) {
    if (!s.IsActived || !s.IsVisibled) continue
    if (filters.servTypeId && s.ServTypeId && filters.servTypeId !== s.ServTypeId) continue
    const field = statusField(s)
    if (!field) continue
    if (s.ServItemId) {
      if (!s.Parts || (filters.servNameId && !itemIds.has(s.ServItemId))) continue
    } else if (
      s.ServItemId == null &&
      s.StatusLevel === 2 &&
      (!s.ParentStatus || !!s.Parts) &&
      !partCodes(s.Parts).some((code) => !filters.servNameId || selected.has(code))
    )
      continue
    if (
      s.StatusLevel === 1 &&
      s.ObjectType === 2 &&
      o.statuses.some(
        (other) =>
          other.StatusLevel === 1 &&
          other.ObjectType === 1 &&
          other.Statusi === s.Statusi &&
          other.ServTypeId === s.ServTypeId &&
          other.IsActived &&
          other.IsVisibled
      )
    )
      continue
    const key = field + ':' + s.Statusi
    if (
      !tabs.has(key) ||
      (filters.servTypeId ? s.ServTypeId === filters.servTypeId : !s.ServTypeId)
    )
      tabs.set(key, s)
  }
  return [...tabs.values()]
}

export const fields: Record<string, string> = {
  create: 'CustomerId* OrderDate* ServTypeId* ServNameId* CustAgentId* Remark',
  bill: 'WaybillNo* BookingNo CarrierId Vessel VoyageNo CustomsPortId ETD ETA ArrivedAt DischargedAt ManifestConfirmedAt OriginPortId DestPortId ConsigneeId* ConsigneeName ConsigneeAddress VatNo ShipperName ShipperAddress Packages GrossWeight Volume Remark',
  invoice:
    'InvoiceNo* InvoiceDate Exporter BussType TransType DealDetails Currency* TtlAmount IsPaymentVoucher Remark',
  goods:
    'LineNo GoodsName* ContainerId GoodsSpec HsCode CountryName SaberNo Unit Quantity Price Amount Currency* NWeight GWeight Measurement Remark',
  box: 'ContainerNo* SizeType SealNo Packages GrossWeight Volume DeliveryAddress ReceiverName ReceiverPhone Remark',
  file: 'AttachmentId* ContainerId Remark',
  auditFile: 'AuditResult* AuditMemo',
  fee: 'Direction* FeeItemId* SupplierId ContainerId Quantity* Unit UnitPrice* TaxRate Currency* Amount* Remark',
  advanceN: 'Reason*',
  reject: 'Reason*',
  cancel: 'Reason*',
  rejectDocs: 'Reason*',
  returnDocs: 'Reason*',
  bulkClose: 'Reason*',
  passDocs: 'ClearanceMode* BrokerId',
  masar: 'MasarSeenAt*',
  declare: 'DeclarationNo* SubmittedAt* ExternalRefNo',
  inspect: 'InspectionNo* InspectionTime* InspectionRemark',
  hold: 'HoldTime* HoldReason* GuaranteeNo',
  guarantee: 'GuaranteeNo*',
  portReturn: 'ReturnedPortTime* Resolution*',
  release: 'ReleasedAt* InspectionRemark',
  resolve: 'ReleasedAt* Resolution*',
  book: 'PickupAppointmentAt* PickupBookingNo* PickupSupplierId PickupPlate PickupDriver PickupPhone',
  pickup: 'PickedUpAt*',
  store: 'YardId* StorageInTime* StorageRemark',
  changeTruck:
    'DeliveryAddress* DeliverySupplierId DeliveryBookingNo DeliveryAppointmentAt DeliveryPlate* DeliveryDriver* DeliveryPhone',
  arrive: 'DeliveryArrivedAt*',
  sign: 'SignedTime* SignedBy* NeedReturn* LastReturnDay SignedRemark',
  returnBook:
    'ReturnAppointmentAt* ReturnSupplierId ReturnBookingNo ReturnPlate ReturnDriver ReturnPhone',
  return: 'ReturnYardId* ReturnedTime* ReturnedRemark'
}
fields.edit = fields.create
export function isDelivery(d?: Detail) {
  return typeof d?.header.NeedDelivery === 'boolean'
    ? d.header.NeedDelivery
    : !!d?.parts.some((x) => x.Code === 'HYPS')
}
export function boxActions(d: Detail, b: Row, o?: Options) {
  if (o && d.header.Statusi === 4) {
    const s = statusDef(o, 'ContainerStatus', Number(b.Statusi), d.header.ServTypeId)
    if (!s?.IsActived || s.IsFinished) return []
    return [...(s.NxStatusiY ? ['advanceY'] : []), ...(s.NxStatusiN ? ['advanceN'] : [])]
  }
  if (d.header.Statusi !== 30 || ![30, 40, 50].includes(Number(d.header.Status1))) return []
  switch (b.Statusi) {
    case 0:
    case 10:
      return d.bill?.ClearanceMode === 3 ? ['sign'] : ['inspect', 'release']
    case 20:
      return ['release', 'hold', 'inspect']
    case 25:
      return ['resolve', 'guarantee', 'portReturn']
    case 30:
      return ['instruct']
    case 40:
      return b.PickupMode === 1 ? ['self'] : ['book']
    case 50:
      return b.PickedUpAt ? ['dispatch', 'store'] : ['pickup', 'book']
    case 55:
      return ['dispatch']
    case 60:
      return b.DeliveryArrivedAt ? ['sign'] : ['arrive', 'sign', 'changeTruck']
    case 80:
      return ['return', 'returnBook']
    default:
      return []
  }
}
export function orderActions(d: Detail, approve: boolean, o: Options) {
  const s = statusDef(o, 'OrderStage', Number(d.header.Status1), d.header.ServTypeId)
  if (s?.ParentStatus === d.header.Statusi && s?.ParentStatus) {
    if (!s.IsActived || s.IsFinished || s.ObjectType === 2 || (d.header.Statusi === 2 && !approve))
      return []
    const ops =
      d.header.Statusi === 1
        ? ['edit']
        : d.header.Statusi === 2
          ? ['passDocs']
          : d.bill?.MasarSeenAt
            ? ['declare', 'masar']
            : ['masar']
    if (s.NxStatusiN)
      ops.push(
        s.CanCancel &&
          statusDef(o, 'OrderStage', s.NxStatusiN, d.header.ServTypeId)?.Code === 'Canceled'
          ? 'cancel'
          : 'advanceN'
      )
    if (d.header.Statusi === 2) ops.push('returnDocs')
    return ops
  }
  switch (d.header.Statusi) {
    case 40:
      return ['submit', 'edit', 'cancel']
    case 10:
      return ['edit', 'reject', 'cancel']
    case 20:
      return approve ? ['approve', 'reject'] : []
    case 30:
      switch (d.header.Status1) {
        case 0:
          return ['sendDocs']
        case 10:
          return ['passDocs', 'rejectDocs']
        case 20:
          return d.bill?.MasarSeenAt ? ['declare', 'masar'] : ['masar']
        case 30:
        case 40:
          return d.header.TypeCode === 'XZC' && !d.boxes.length ? ['bulkClose'] : []
      }
  }
  return []
}
export function consigneeFields(consignees: Row[], id: Value | undefined) {
  const row = id ? consignees.find((item) => Number(item.Id) === Number(id)) : undefined
  if (!row) return { VatNo: '' }
  // 海运选项使用数据库列名，收货主体资料使用小驼峰字段名。税号按文本保留前导零。
  const vat = row.CustVatNo ?? row.CustVATNo ?? row.custVatNo
  return {
    ConsigneeName: String(row.NameEn ?? ''),
    ConsigneeAddress: String(row.Address ?? ''),
    VatNo: String(vat ?? '').trim()
  }
}
export function option(row: Row) {
  return {
    value: Number(row.Id),
    label: [row.Code, row.DisplayName || row.NameCn || row.NameEn || row.NameLc || row.ContainerNo]
      .filter(Boolean)
      .join(' · ')
  }
}
export const choices: Record<string, [Value, Parameters<typeof seaText>[0]][]> = {
  Direction: [
    [1, 'Receive'],
    [2, 'Pay']
  ],
  PickupMode: [
    [1, 'SelfPickup'],
    [2, 'Arrange']
  ],
  ClearanceMode: [
    [1, 'OwnClearance'],
    [2, 'Outsource'],
    [3, 'OutsourceAll']
  ],
  AuditResult: [
    [1, 'Approve'],
    [2, 'Reject']
  ]
}
export function source(key: string, o: Options, d?: Detail) {
  if (key.endsWith('SupplierId') || ['BrokerId', 'YardId', 'ReturnYardId'].includes(key))
    return o.suppliers
  const sources: Record<string, Row[] | undefined> = {
    CustomerId: o.customers,
    ServNameId: o.products,
    CustAgentId: o.custAgents ?? [],
    CarrierId: o.carriers ?? [],
    ServTypeId: o.types,
    ConsigneeId: o.consignees,
    CustomsPortId: o.ports,
    FeeItemId: o.fees,
    ContainerId: d?.boxes
  }
  return sources[key]
}
export function displayStatus(r: Row, k: string) {
  if (k === 'ContainerStatus') {
    if (r.ReturnedTime) return 90
    if (r.SignedTime) return 70
    return r.ContainerStatus ?? r.Statusi
  }
  if (k === 'OrderStage') {
    if ([1, 2, 3, 4, 8, 9].includes(Number(r.OrderStatus))) return r.OrderStage
    if (r.OrderStatus === 10) return 0
    if (r.OrderStatus === 40) return 99
    if (r.OrderStatus === 20) return 10
    if (r.OrderStatus === 90 || r.OrderStatus === 99) return r.OrderStatus
    if (r.OrderStage === 50 || r.OrderStage === 0 || r.OrderStage === 10) return null
  }
  return r[k]
}
export function format(r: Row, k: string, o: Options, d?: Detail): string {
  const v = displayStatus(r, k)
  if (k === 'CustomerName' && r.CustomerCode) {
    return [r.CustomerCode, v].filter(Boolean).join(' · ')
  }
  if (k === 'Progress') {
    if (r.ReleasedCount == null || r.ContainerCount == null) return '—'
    return r.ReleasedCount + ' / ' + r.ContainerCount
  }
  if (v == null || v === '') return '—'
  if (['OrderStatus', 'OrderStage', 'ContainerStatus'].includes(k))
    return statusName(o, k, Number(v), r.ServTypeId ?? d?.header.ServTypeId)
  if (k === 'EventCode') return actionLabel(String(v).replace(/Bill$/, '')) || String(v)
  if (typeof v === 'boolean') return seaText(v ? 'Yes' : 'No')
  const ref = source(k, o, d)?.find((x) => x.Id === v)
  if (ref) return option(ref).label
  if (choices[k]) {
    const code = choices[k].find(([x]) => x === v)?.[1]
    return code ? seaText(code) : String(v)
  }
  if (typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v))
    return v.replace('T', ' ').slice(0, k.endsWith('Date') || k === 'LastReturnDay' ? 10 : 16)
  return String(v)
}

export function newRequestId() {
  return (
    crypto.randomUUID?.() ??
    'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) =>
      (
        (crypto.getRandomValues(new Uint8Array(1))[0] & (c === 'x' ? 15 : 3)) |
        (c === 'x' ? 0 : 8)
      ).toString(16)
    )
  )
}
