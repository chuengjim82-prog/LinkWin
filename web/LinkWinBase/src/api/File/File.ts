import type {
  Bucket,
  BucketSave,
  FileArea,
  FileAreaSave,
  FileRow,
  Page,
  UploadMeta,
  UploadSession
} from '@/types/File/File'
import { fileDelete, fileDownload, fileGet, filePost, filePut } from '@/api/Common/Request'

function query(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value))
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

export function pageBuckets(page: number, size: number, keyword: string, signal?: AbortSignal) {
  return fileGet<Page<Bucket>>(`/api/file/bucket${query({ page, size, keyword })}`, signal)
}

export function listBuckets(signal?: AbortSignal) {
  return fileGet<Bucket[]>('/api/file/bucket/list', signal)
}

export function createBucket(body: BucketSave) {
  return filePost<unknown, BucketSave>('/api/file/bucket', body)
}

export function updateBucket(id: number, body: BucketSave) {
  return filePut<unknown, BucketSave>(`/api/file/bucket/${id}`, body)
}

export function deactivateBucket(id: number) {
  return filePut<unknown, undefined>(`/api/file/bucket/${id}/deactivate`, undefined)
}

export function deleteBucket(id: number) {
  return fileDelete<unknown>(`/api/file/bucket/${id}`)
}

export function pageAreas(page: number, size: number, keyword: string, signal?: AbortSignal) {
  return fileGet<Page<FileArea>>(`/api/file/area${query({ page, size, keyword })}`, signal)
}

export function createArea(body: FileAreaSave) {
  return filePost<unknown, FileAreaSave>('/api/file/area', body)
}

export function updateArea(id: number, body: FileAreaSave) {
  return filePut<unknown, FileAreaSave>(`/api/file/area/${id}`, body)
}

export function deleteArea(id: number) {
  return fileDelete<unknown>(`/api/file/area/${id}`)
}

export function pageFiles(
  page: number,
  size: number,
  keyword: string,
  bucketId?: number,
  signal?: AbortSignal
) {
  return fileGet<Page<FileRow>>(
    `/api/file/form-file-vw${query({ page, size, keyword, bucketId })}`,
    signal
  )
}

export function uploadFile(meta: UploadMeta, file: File) {
  const body = new FormData()
  body.append('bucketName', meta.bucketName)
  body.append('appName', meta.appName)
  body.append('areaName', meta.areaName)
  body.append('ownerKey', meta.ownerKey)
  body.append('ownerId', String(meta.ownerId))
  body.append('file', file)
  return filePost<unknown, FormData>('/api/file/file/upload', body)
}

export function initiateUpload(meta: UploadMeta, file: File, chunkSize: number) {
  return filePost<UploadSession, object>('/api/file/upload/initiate', {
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
  return filePost<unknown, FormData>('/api/file/upload/chunk', body)
}

export function completeUpload(sessionKey: string) {
  return filePost<unknown, { sessionKey: string }>('/api/file/upload/complete', { sessionKey })
}

export function abortUpload(sessionKey: string) {
  return filePost<unknown, { sessionKey: string }>('/api/file/upload/abort', { sessionKey })
}

export function deleteFile(id: number, deleterNic: string) {
  return filePost<unknown, { deleterNic: string }>(`/api/file/file/${id}/delete`, { deleterNic })
}

export function downloadFile(id: number, fallback: string) {
  return fileDownload(`/api/file/file/${id}/content`, fallback)
}
