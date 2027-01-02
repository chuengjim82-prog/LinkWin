import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'
import { formatInstant } from '@shared/timeZone'
import type { Edit } from './Command'
import { missingRequiredAttachments, boxActions, fields, isDelivery, type Detail } from './model'

dayjs.extend(utc)
export const isDate = (k: string) => k.endsWith('Date') || k === 'LastReturnDay'
export const isTime = (k: string) => k.endsWith('At') || k.endsWith('Time') || k === 'ETA'
function initialValues({ action: a, row, box }: Edit, d?: Detail) {
  const defaults: Record<string, string | number | boolean | null | undefined | dayjs.Dayjs> = {
    OrderDate: dayjs().format('YYYY-MM-DD'),
    Currency: d?.invoice?.Currency || 'SAR',
    Quantity: 1,
    ClearanceMode: 1,
    ...box,
    ...row
  }
  if (a === 'passDocs') defaults.CustAgentId = d?.header.CustAgentId ?? undefined
  if (a === 'masar') defaults.MasarSeenAt = d?.bill?.MasarSeenAt ?? d?.bill?.MasarCandidateAt
  if (a === 'declare') {
    for (const key of ['DeclarationNo', 'SubmittedAt', 'ExternalRefNo'])
      defaults[key] = d?.bill?.[key]
  }
  if (a === 'file' || a === 'fee' || a === 'goods')
    defaults.ContainerId = row?.ContainerId ?? box?.Id ?? undefined
  if (a.startsWith('fee')) {
    defaults.Remark = row?.Remark ?? undefined
    defaults.SupplierId = row?.SupplierId || undefined
    defaults.Amount = row?.Amount || undefined
    defaults.Currency = row?.Currency || d?.invoice?.Currency || undefined
  }
  return defaults
}

export function commandDefaults(edit: Edit, d?: Detail) {
  const { action: a, row, box, doc } = edit
  const candidates =
    d && ['inspect', 'release'].includes(a)
      ? d.boxes.filter((x) => x.Id !== box?.Id && boxActions(d, x).includes(a))
      : []
  const delivery = isDelivery(d)
  const spec =
    a === 'instruct'
      ? delivery
        ? 'InstructedAt* DeliveryAddress* ReceiverName ReceiverPhone LastReturnDay'
        : 'InstructedAt* PickupMode*'
      : a === 'dispatch'
        ? fields.changeTruck +
          ' DeliveryStartTime*' +
          (box?.Status2i === 55 ? ' StorageOutTime*' : '')
        : fields[a] || ''
  const missing = a === 'passDocs' && d ? missingRequiredAttachments(d.files, d.header) : []
  const entries = spec
    .split(' ')
    .filter((field) => field && (field !== 'ContainerId' || d?.header.DetailType !== 2))
  const split = box?.Status2i === 0 && ['inspect', 'release', 'sign'].includes(a)
  const defaults = initialValues(edit, d)
  const docs = (d?.documents ?? []).filter(
    (x) =>
      x.AttnType === doc && (!x.ServStatusId || x.ServStatusId === (box ?? d?.header)?.Status2Id)
  )
  if (a === 'file' && docs.length === 1) defaults.AttachmentId = docs[0].Id
  if (a === 'dispatch') {
    for (const key of ['SupplierId', 'Plate', 'Driver', 'Phone'])
      defaults['Delivery' + key] = box?.['Pickup' + key]
  }
  for (const field of entries) {
    const k = field.replace('*', '')
    if (isDate(k) || isTime(k))
      defaults[k] = defaults[k]
        ? isTime(k)
          ? dayjs.utc(formatInstant(String(defaults[k])))
          : dayjs(String(defaults[k]).slice(0, 10))
        : k !== 'MasarSeenAt' && field.endsWith('*') && !k.includes('Appointment')
          ? isTime(k)
            ? dayjs.utc(formatInstant(Date.now()))
            : dayjs()
          : undefined
  }
  return {
    candidates,
    delivery,
    missing,
    entries,
    split,
    defaults,
    docs,
    payTypes: edit.payTypes,
    category: row?.SuppType
  }
}
