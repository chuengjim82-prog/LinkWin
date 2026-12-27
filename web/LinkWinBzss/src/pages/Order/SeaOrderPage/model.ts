import type { Detail, Options, Row, StatusDef, Value } from '@/types/seaOrder'

export type { Detail, Options, Row, StatusDef, Value } from '@/types/seaOrder'
export { post, root } from '@/api/seaOrder'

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

export const actions: Record<string, string> = {
  advanceY: '提交下一状态',
  advanceN: '按 N 分支提交',
  create: '新增海运订单',
  edit: '编辑订单',
  saveOrder: '保存订单',
  bill: '提单信息',
  invoice: '商业发票',
  goods: '商品明细',
  box: '货柜信息',
  removeBox: '移除货柜',
  removeGoods: '移除商品',
  fee: '登记费用',
  file: '上传资料',
  auditFile: '审核附件',
  uploadOrderFile: '上传订单附件',
  replaceOrderFile: '重新上传订单附件',
  removeOrderFile: '删除订单附件文件',
  submit: '提交委托',
  confirm: '提交审核',
  approve: '审核通过',
  reject: '退回委托',
  cancel: '取消委托',
  sendDocs: '提交资料审核',
  passDocs: '资料审核通过',
  returnDocs: '退回资料上传',
  rejectDocs: '退回补件',
  masar: '登记 MASAR',
  declare: '登记 Fasha 申报',
  bulkClose: '散装船完结',
  activate: '分柜待处理',
  inspect: '登记查验',
  hold: '扣货 / 保函',
  guarantee: '登记保函',
  portReturn: '确认退港',
  release: '放行',
  resolve: '解除并放行',
  instruct: '下达运输指令',
  self: '确认客户自提',
  book: '车辆预约',
  pickup: '确认提柜',
  store: '堆场入场',
  dispatch: '发车派送',
  changeTruck: '变更派送车辆',
  arrive: '登记到达',
  sign: '登记签收',
  returnBook: '还柜预约',
  return: '确认还柜'
}
export const labels: Record<string, string> = {
  OrderId: 'ID',
  OrderNo: '订单号',
  DocumentCount: '已传资料种类',
  CustomerName: '客户',
  CustomerId: '客户',
  ServTypeName: '业务子类',
  ServName: '产品服务',
  ServTypeId: '业务子类',
  ServNameId: '产品服务',
  CustAgentId: '清关代理',
  OrderDate: '订单日期',
  SaleManId: '销售人员 ID',
  OperatorId: '操作人员 ID',
  Remark: '备注',
  Reason: '原因 / 依据',
  OrderStatus: '管理状态',
  OrderStage: '业务阶段',
  Progress: '放行 / 总柜',
  SignedCount: '已签收',
  PendingReturnCount: '待还柜',
  ReturnedPortCount: '退港',
  ClosedCount: '已结柜',
  GoodsLineCount: '商品行数',
  WaybillNo: '提单号',
  BookingNo: '订舱号',
  CarrierId: '船公司',
  Vessel: '船名',
  VoyageNo: '航次',
  OriginPortId: '起运港 ID',
  DestPortId: '目的港 ID',
  CustomsPortId: '清关口岸',
  ETD: '预计离港',
  ETA: '预计到港',
  ArrivedAt: '实际到港',
  DischargedAt: '卸船时间',
  ManifestConfirmedAt: '舱单确认',
  ShipperName: '发货人',
  ShipperAddress: '发货地址',
  ConsigneeId: '收货主体',
  ConsigneeName: '收货人',
  ConsigneeAddress: '收货地址',
  VatNo: 'VAT 税号',
  Packages: '件数',
  GrossWeight: '毛重',
  Volume: '体积',
  ClearanceMode: '清关方式',
  BrokerId: '清关供应商',
  MasarSeenAt: 'MASAR 获取时间',
  DeadlineAt: '申报截止',
  DeclarationNo: '申报号',
  SubmittedAt: '申报时间',
  ExternalRefNo: '外部单号',
  SplitAt: '分柜时间',
  InvoiceNo: '发票号',
  InvoiceDate: '发票日期',
  Exporter: '出口商',
  BussType: '贸易类型',
  TransType: '运输方式',
  DealDetails: '成交条款',
  Currency: '币种',
  TtlAmount: '发票金额',
  IsPaymentVoucher: '付款凭证',
  InvoiceAmount: '发票金额',
  InvoiceCurrency: '发票币种',
  ContainerId: '货柜',
  LineNo: '行号',
  GoodsName: '商品名称',
  GoodsSpec: '规格',
  HsCode: 'HS 编码',
  CountryName: '原产国',
  SaberNo: 'SABER 编号',
  Unit: '单位',
  Quantity: '数量',
  Price: '单价',
  Amount: '金额',
  NWeight: '净重',
  GWeight: '毛重',
  Measurement: '体积',
  ContainerNo: '柜号',
  SizeType: '柜型',
  SealNo: '封号',
  ContainerStatus: '货柜状态',
  InspectionNo: '查验编号',
  InspectionTime: '查验时间',
  InspectionRemark: '查验说明',
  HoldTime: '扣货时间',
  HoldReason: '异常原因',
  GuaranteeNo: '保函号',
  ReturnedPortTime: '退港时间',
  Resolution: '处理结果',
  ReleasedAt: '放行时间',
  InstructedAt: '指令时间',
  PickupMode: '提货责任',
  DeliveryAddress: '派送地址',
  ReceiverName: '收件人',
  ReceiverPhone: '收件电话',
  LastReturnDay: '最迟还柜日',
  PickedUpAt: '实际提柜',
  YardId: '暂存堆场',
  StorageInTime: '入场时间',
  StorageRemark: '暂存说明',
  StorageOutTime: '出场时间',
  DeliveryStartTime: '发车时间',
  DeliveryArrivedAt: '到达时间',
  SignedTime: '签收时间',
  SignedBy: '签收人',
  SignedRemark: '签收说明',
  NeedReturn: '需要还柜',
  ReturnYardId: '还柜堆场',
  ReturnedTime: '还柜时间',
  ReturnedRemark: '还柜备注',
  ClosedAt: '完结时间',
  CloseReason: '完结原因',
  UpdateTime: '最近更新',
  SupplierId: '供应商',
  Direction: '收支方向',
  FeeItemId: '费用项目',
  UnitPrice: '成交单价',
  TaxRate: '税率',
  AttachmentId: '资料类型',
  AttnType: '资料类型',
  AttnName: '资料名称',
  FileNameO: '文件原名',
  IsUpload: '已上传',
  UploadTime: '上传时间',
  IsNeedful: '是否必须',
  NeAudit: '需要审核',
  IsAudit: '已审核',
  AuditTime: '审核时间',
  AuditMemo: '审核说明',
  NeExtract: '需要提取',
  IsExtract: '已提取',
  IsQuoted: '已引用',
  AuditResult: '审核结果',
  CreatorNic: '登记人',
  CreateTime: '登记时间',
  EventCode: '操作',
  OccurredAt: '操作时间',
  FromStatus: '原状态',
  ToStatus: '新状态',
  Manifest: '确认完整柜清单'
}
for (const [prefix, name] of Object.entries({ Pickup: '提柜', Delivery: '派送', Return: '还柜' })) {
  for (const [key, label] of Object.entries({
    SupplierId: '承运商',
    AppointmentAt: '预约时间',
    BookingNo: '预约号',
    Plate: '车牌',
    Driver: '司机',
    Phone: '电话'
  }))
    labels[prefix + key] = name + label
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
    ConsigneeName: row.NameEn ?? '',
    ConsigneeAddress: row.Address ?? '',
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
export const choices: Record<string, [Value, string][]> = {
  Direction: [
    [1, '应收'],
    [2, '应付']
  ],
  PickupMode: [
    [1, '客户自提'],
    [2, '我方约车']
  ],
  ClearanceMode: [
    [1, '我方清关'],
    [2, '仅外包清关'],
    [3, '第三方整段操作']
  ],
  AuditResult: [
    [1, '通过'],
    [2, '退回']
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
  if (k === 'EventCode') return actions[String(v).replace(/Bill$/, '')] || String(v)
  if (typeof v === 'boolean') return v ? '是' : '否'
  const ref = source(k, o, d)?.find((x) => x.Id === v)
  if (ref) return option(ref).label
  if (choices[k]) return choices[k].find(([x]) => x === v)?.[1] || String(v)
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
