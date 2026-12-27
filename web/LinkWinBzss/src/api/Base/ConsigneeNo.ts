import { api } from '@/api'
import { loadAll } from '@/api/Common/LoadAll'
import type { ConsigneeNoInput, Reference } from '@/types/Base/ConsigneeNo'
import type { FileBinding } from '@/types/File/FormFile'
export const consigneeNoPath = '/bzss/api/base/consignee-no'
export const loadConsignees = () => loadAll<Reference>('/bzss/api/base/consignee')
export const loadPorts = () => loadAll<Reference>('/bzss/api/base/supp-cust-port')
export const deleteLetter = (id: number) =>
  api<void>(consigneeNoPath + '/' + id, { method: 'DELETE' })
export const saveLetter = (id: number | undefined, body: ConsigneeNoInput) =>
  api<void>(id === undefined ? consigneeNoPath : consigneeNoPath + '/' + id, {
    method: id === undefined ? 'POST' : 'PUT',
    body: JSON.stringify(body)
  })
export const bindLetterFile = (id: number, body: FileBinding) =>
  api<void>(consigneeNoPath + '/' + id + '/file', { method: 'PUT', body: JSON.stringify(body) })
