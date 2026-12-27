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
