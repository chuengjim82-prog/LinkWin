import { fileDelete, fileDownload, fileGet, filePost, filePut } from './request'

export const bucketKindOptions = [
  { value: 'Local', label: '本地' },
  { value: 'Aliyun', label: '阿里云' },
  { value: 'Tencent', label: '腾讯云' }
] as const

export type BucketKind = (typeof bucketKindOptions)[number]['value']

export function bucketKindLabel(kind?: string) {
  return bucketKindOptions.find((item) => item.value === kind)?.label ?? kind ?? ''
}

export interface BucketSave {
  bucketKind: string
  bucketName: string
  bindDomain: string
  sortIndex?: number | null
  remark?: string
  isActived: boolean
}

export interface Bucket {
  id: number
  bucketKind?: string
  bucketName?: string
  bindDomain?: string
  sortIndex?: number | null
  remark?: string
  isActived?: boolean
  creatorNic?: string
  createTime?: string
  updaterNic?: string
  updateTime?: string
  deleterNic?: string
  deleteTime?: string
}

export function formatUtcLocal(value?: string) {
  if (!value) return ''
  const hasZone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value)
  const date = new Date(hasZone ? value : `${value.replace(' ', 'T')}Z`)
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleString('zh-CN')
}

export interface FileRow {
  id: number
  bucketName?: string
  appName?: string
  areaName?: string
  ownerKey?: string
  ownerId?: number
  fileNameO?: string
  fileSize?: number
  fileType?: string
  fileUrl?: string
  createTime?: string
}

export interface Page<T> {
  total: number
  items: T[]
}

export interface UploadMeta {
  bucketName: string
  appName: string
  areaName: string
  ownerKey: string
  ownerId: number
}

export interface UploadSession {
  sessionKey: string
  chunkSize: number
  totalChunks: number
}

function query(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

export function pageBuckets(page: number, size: number, keyword: string) {
  return fileGet<Page<Bucket>>(`/api/file/buckets${query({ page, size, keyword })}`)
}

export function listBuckets() {
  return fileGet<Bucket[]>('/api/file/buckets/list')
}

export function createBucket(body: BucketSave) {
  return filePost<unknown, BucketSave>('/api/file/buckets', body)
}

export function updateBucket(id: number, body: BucketSave) {
  return filePut<unknown, BucketSave>(`/api/file/buckets/${id}`, body)
}

export function deactivateBucket(id: number) {
  return filePut<unknown, undefined>(`/api/file/buckets/${id}/deactivate`, undefined)
}

export function deleteBucket(id: number) {
  return fileDelete<unknown>(`/api/file/buckets/${id}`)
}

export interface FileAreaSave {
  bucketId: number
  appName: string
  areaName: string
  ownerKey: string
  sortIndex?: number | null
  remark?: string
}

export interface FileArea {
  id: number
  bucketId?: number
  bucketName?: string
  appName?: string
  areaName?: string
  ownerKey?: string
  sortIndex?: number | null
  remark?: string
  creatorNic?: string
  createTime?: string
  updaterNic?: string
  updateTime?: string
}

export function pageAreas(page: number, size: number, keyword: string) {
  return fileGet<Page<FileArea>>(`/api/file/areas${query({ page, size, keyword })}`)
}

export function createArea(body: FileAreaSave) {
  return filePost<unknown, FileAreaSave>('/api/file/areas', body)
}

export function updateArea(id: number, body: FileAreaSave) {
  return filePut<unknown, FileAreaSave>(`/api/file/areas/${id}`, body)
}

export function deleteArea(id: number) {
  return fileDelete<unknown>(`/api/file/areas/${id}`)
}

export function pageFiles(page: number, size: number, keyword: string, bucketId?: number) {
  return fileGet<Page<FileRow>>(`/api/file/form-file-vw${query({ page, size, keyword, bucketId })}`)
}

export function uploadFile(meta: UploadMeta, file: File) {
  const body = new FormData()
  body.append('bucketName', meta.bucketName)
  body.append('appName', meta.appName)
  body.append('areaName', meta.areaName)
  body.append('ownerKey', meta.ownerKey)
  body.append('ownerId', String(meta.ownerId))
  body.append('file', file)
  return filePost<unknown, FormData>('/api/file/files/upload', body)
}

export function initiateUpload(meta: UploadMeta, file: File, chunkSize: number) {
  return filePost<UploadSession, object>('/api/file/uploads/initiate', {
    ...meta,
    fileName: file.name,
    fileSize: file.size,
    fileType: file.type,
    chunkSize
  })
}

export function uploadChunk(sessionKey: string, partNumber: number, chunk: Blob, fileName: string) {
  const body = new FormData()
  body.append('sessionKey', sessionKey)
  body.append('partNumber', String(partNumber))
  body.append('chunk', chunk, fileName)
  return filePost<unknown, FormData>('/api/file/uploads/chunk', body)
}

export function completeUpload(sessionKey: string) {
  return filePost<unknown, { sessionKey: string }>('/api/file/uploads/complete', { sessionKey })
}

export function abortUpload(sessionKey: string) {
  return filePost<unknown, { sessionKey: string }>('/api/file/uploads/abort', { sessionKey })
}

export function deleteFile(id: number, deleterNic: string) {
  return filePost<unknown, { deleterNic: string }>(`/api/file/files/${id}/delete`, { deleterNic })
}

export function downloadFile(id: number) {
  return fileDownload(`/api/file/files/${id}/content`)
}
