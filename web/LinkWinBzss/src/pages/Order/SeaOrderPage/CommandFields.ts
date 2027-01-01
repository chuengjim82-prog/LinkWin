import type dayjs from 'dayjs'
export type CommandFields = {
  MasarSeenAt?: dayjs.Dayjs
  ConsigneeId?: number
  BrokerAuthCode?: string
  CustomsPortId?: number
  FeeItemId?: number
  SupplierId?: number
  ContainerId?: number
  AuditResult?: number
  AuditMemo?: string
  AttachmentId?: number
  FormFileId?: number
  Quantity?: number
  Price?: number
  ConsigneeName?: string
  Amount?: number
}
