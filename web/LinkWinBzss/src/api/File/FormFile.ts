import { getLanguage } from '@shared/i18n/languageStore'
import type { FormFileTarget, UploadedFormFile, UploadOptions } from '@/types/File/FormFile'
import { ApiError, api, readEnvelope, resolveUrl } from '@/api'
import { clearSession } from '@/session'
import { sso } from '@/sso'

const fallbackMessages = {
  NoBucket: 'Message.NoBucket',
  Expired: 'Message.FileExpired',
  OpenFailed: 'Message.FileOpen',
  UploadFailed: 'Message.FileUpload'
} as const
export class FileRequestError extends ApiError {
  constructor(
    readonly reason: keyof typeof fallbackMessages,
    status: number
  ) {
    super(getLanguage().ui(fallbackMessages[reason]), status)
  }
}
let bucketName: Promise<string> | undefined

export function ensureBucketName() {
  bucketName ??= api<{ items?: { bucketName?: string }[] }>(
    '/file/api/file/bucket?page=1&size=20'
  ).then((page) => {
    const name = page.items?.find((item) => item.bucketName?.trim())?.bucketName?.trim()
    if (!name) throw new FileRequestError('NoBucket', 400)
    return name
  })
  return bucketName.catch((error: unknown) => {
    bucketName = undefined
    throw error
  })
}

export async function consigneeFileTarget(consigneeId: number): Promise<FormFileTarget> {
  return {
    bucketName: await ensureBucketName(),
    appName: 'BZSS',
    areaName: 'Base',
    ownerKey: 'Consignee',
    ownerId: consigneeId
  }
}

export function deleteFormFile(id: number, deleterNic: string) {
  return api<unknown>(`/file/api/file/file/${id}/delete`, {
    method: 'POST',
    body: JSON.stringify({ deleterNic })
  })
}

export function formFileUrl(id: number) {
  return api<string>(`/file/api/file/file/${id}/url`)
}

export async function fetchFormFileContent(id: number) {
  const headers = new Headers()
  const token = await sso.token()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  const response = await fetch(resolveUrl(`/file/api/file/file/${id}/content`), { headers })
  if (response.status === 401) {
    clearSession()
    throw new FileRequestError('Expired', 401)
  }
  const contentType = response.headers.get('content-type') || ''
  if (!response.ok || contentType.includes('application/json')) {
    const body = readEnvelope(await response.json().catch(() => null))
    if (body.code === 401) {
      clearSession()
      throw body.message ? new ApiError(body.message, 401) : new FileRequestError('Expired', 401)
    }
    throw body.message
      ? new ApiError(body.message, response.status)
      : new FileRequestError('OpenFailed', response.status)
  }
  return { blob: await response.blob(), contentType }
}

export async function uploadFormFile(
  file: File,
  target: FormFileTarget,
  options: UploadOptions,
  onProgress: (percent: number) => void
): Promise<UploadedFormFile> {
  if (options.useChunked) return uploadInChunks(file, target, options.chunkSizeKb, onProgress)
  const form = new FormData()
  form.append('BucketName', target.bucketName)
  form.append('AppName', target.appName)
  form.append('AreaName', target.areaName)
  form.append('OwnerKey', target.ownerKey)
  form.append('OwnerId', String(target.ownerId))
  form.append('file', file)
  return send<UploadedFormFile>('/file/api/file/file/upload', form, (loaded, total) => {
    onProgress(total > 0 ? Math.round((loaded / total) * 100) : 0)
  })
}

async function uploadInChunks(
  file: File,
  target: FormFileTarget,
  chunkSizeKb: number,
  onProgress: (percent: number) => void
) {
  const chunkSize = Math.min(Math.max(chunkSizeKb, 64), 8192) * 1024
  const initiated = await api<{ sessionKey: string; totalChunks: number }>(
    '/file/api/file/upload/initiate',
    {
      method: 'POST',
      body: JSON.stringify({
        bucketName: target.bucketName,
        appName: target.appName,
        areaName: target.areaName,
        ownerKey: target.ownerKey,
        ownerId: target.ownerId,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type,
        chunkSize
      })
    }
  )
  let sent = 0
  for (let part = 1; part <= initiated.totalChunks; part += 1) {
    const start = (part - 1) * chunkSize
    const blob = file.slice(start, Math.min(start + chunkSize, file.size))
    const form = new FormData()
    form.append('sessionKey', initiated.sessionKey)
    form.append('partNumber', String(part))
    form.append('chunk', blob, file.name)
    const before = sent
    await send<unknown>('/file/api/file/upload/chunk', form, (loaded) => {
      const current = before + loaded
      onProgress(file.size > 0 ? Math.min(99, Math.round((current / file.size) * 100)) : 0)
    })
    sent += blob.size
  }
  const completed = await api<UploadedFormFile>('/file/api/file/upload/complete', {
    method: 'POST',
    body: JSON.stringify({ sessionKey: initiated.sessionKey })
  })
  onProgress(100)
  return completed
}

function send<T>(
  path: string,
  body: FormData,
  onProgress?: (loaded: number, total: number) => void
): Promise<T>
async function send(
  path: string,
  body: FormData,
  onProgress?: (loaded: number, total: number) => void
) {
  const token = await sso.token()
  return new Promise<unknown>((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', resolveUrl(path))
    if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)
    if (onProgress) {
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) onProgress(event.loaded, event.total)
      }
    }
    xhr.onload = () => {
      try {
        resolve(readBody(xhr.status, xhr.responseText))
      } catch (error) {
        reject(error instanceof Error ? error : new FileRequestError('UploadFailed', 0))
      }
    }
    xhr.onerror = () => reject(new FileRequestError('UploadFailed', 0))
    xhr.send(body)
  })
}

function readBody(status: number, text: string) {
  const body = readEnvelope(text ? JSON.parse(text) : null)
  if (status === 401 || body.code === 401)
    throw body.message ? new ApiError(body.message, 401) : new FileRequestError('Expired', 401)
  if (status < 200 || status >= 300 || body.code !== 0)
    throw body.message
      ? new ApiError(body.message, status)
      : new FileRequestError('UploadFailed', status)
  return body.data
}
