import { api } from '@/api'
import type { FileBinding } from '@/types/File/FormFile'
export const bindConsigneeFile = (id: number, body: FileBinding) =>
  api<void>('/bzss/api/base/consignee/files/' + id, { method: 'PUT', body: JSON.stringify(body) })
