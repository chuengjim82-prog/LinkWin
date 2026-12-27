export type FormFileTarget = {
  bucketName: string
  appName: string
  areaName: string
  ownerKey: string
  ownerId: number
}
export type UploadedFormFile = {
  id: number
  fileNameO: string
  fileNameN: string
  fileUrl: string
}
export type UploadOptions = {
  useChunked: boolean
  chunkSizeKb: number
}
export type FileBinding = Pick<UploadedFormFile, 'fileNameO' | 'fileNameN'> & { formFileId: number }
