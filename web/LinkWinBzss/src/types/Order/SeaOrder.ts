export type Value = string | number | boolean | null
export type Row = Record<string, Value>

// 海运仓储返回扁平数据库记录。旧版轨迹中的快照也使用相同的字段格式。
export function isSeaRow(value: unknown): value is Row {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Object.values(value).every(
      (field: unknown) =>
        field === null ||
        typeof field === 'string' ||
        typeof field === 'number' ||
        typeof field === 'boolean'
    )
  )
}

export type Detail = {
  header: Row
  bill: Row | null
  invoice: Row | null
  boxes: Row[]
  goods: Row[]
  events: Row[]
  files: Row[]
  costs: Row[]
  parts: Row[]
  documents: Row[]
  fees: Row[]
}
export type Options = {
  statuses: StatusDef[]
  customers: Row[]
  products: Row[]
  types: Row[]
  ports: Row[]
  consignees: Row[]
  suppliers: Row[]
  custAgents: Row[]
  carriers: Row[]
  customs: Row[]
  fees: Row[]
  canRollback?: boolean
  canApprove: boolean
}
export type StatusDef = {
  Id?: number
  ParentId?: number
  ParentStatus?: number | null
  NxStatusiY?: number
  NxStatusiN?: number
  CanCancel?: boolean
  StatusLevel: number
  ObjectType: number
  Statusi: number
  Code: string
  DisplayName: string
  DisColor: string
  IsActived: boolean
  IsVisibled: boolean
  IsFinished: boolean
  ServTypeId: number | null
  ServItemId?: number
  Parts: string | null
}

export type SeaFilters = {
  numbers?: string
  containerNumbers?: string
  customerId?: number
  customsPortId?: number
  servTypeId?: number
  servNameId?: number
  start?: string
  end?: string
}

// 订单与货柜允许使用相同的业务数值。全部订单不向后台传二级状态。
export type SeaTask =
  { scope: 'all'; code?: never } | { scope: 'order' | 'container'; code: number }
export type SeaSelection = SeaTask & { status?: number }
export type SeaSearch = SeaFilters & SeaSelection & { page: number; size: number }

export type SeaCount = { Code: number; Qty: number }

export type SeaOrderItem = {
  OrderId: number
  OrderNo: string
  Status1Id?: number | null
  Status2Id?: number | null
  OrderStatus: number
  OrderStage: number | null
  ServTypeId: number | null
  CustomerName: string | null
  WaybillNo: string | null
  // 订单列表的投影
  ServTypeName?: string | null
  ServName?: string | null
  InvoiceNo?: string | null
  Vessel?: string | null
  VoyageNo?: string | null
  ETA?: string | null
  ReleasedCount?: number
  ContainerCount?: number
  SignedCount?: number
  PendingReturnCount?: number
  ReturnedPortCount?: number
  ClosedCount?: number
  ConsigneeName?: string | null
  CustomsPortId?: number | null
  ArrivedAt?: string | null
  OrderDate?: string | null
  DeadlineAt?: string | null
  DocumentCount?: number
  // 货柜列表的投影
  ContainerId?: number
  ContainerNo?: string
  SizeType?: string | null
  ContainerStatusId?: number | null
  ContainerStatus?: number
  UpdateTime?: string | null
  SupplierId?: number | null
  PickupDriver?: string | null
  PickupPlate?: string | null
  DeliveryDriver?: string | null
  DeliveryPlate?: string | null
  DeliveryAddress?: string | null
  LastReturnDay?: string | null
  SignedTime?: string | null
  ReturnedTime?: string | null
  CloseReason?: string | null
}

export type SeaCounts = {
  primary: SeaCount[]
  stages: SeaCount[]
  counts: SeaCount[]
}
export type SeaSearchResult = SeaCounts & {
  total: number
  items: SeaOrderItem[]
}
