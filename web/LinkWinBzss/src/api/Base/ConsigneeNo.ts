import type { CustPort } from '@/types/Base/CustPort'
import { custPortPath } from './CustPort'
import { api } from '@/api'
import { loadAll } from '@/api/Common/LoadAll'
import type { ConsigneeNoInput, Reference } from '@/types/Base/ConsigneeNo'
import type { FileBinding } from '@/types/File/FormFile'
export const consigneeNoPath = '/bzss/api/base/consignee-no'
export const loadConsignees = () => loadAll<Reference>('/bzss/api/base/consignee')
export const loadPorts = () =>
  loadAll<CustPort>(custPortPath, {}).then((rows) => rows.filter((row) => row.isActived))
export const deleteLetter = (id: number) =>
  api<void>(consigneeNoPath + '/' + id, { method: 'DELETE' })
export const saveLetter = (id: number | undefined, body: ConsigneeNoInput) =>
  api<void>(id === undefined ? consigneeNoPath : consigneeNoPath + '/' + id, {
    method: id === undefined ? 'POST' : 'PUT',
    body: JSON.stringify(body)
  })
export const bindLetterFile = (id: number, body: FileBinding) =>
  api<void>(consigneeNoPath + '/' + id + '/file', { method: 'PUT', body: JSON.stringify(body) })
