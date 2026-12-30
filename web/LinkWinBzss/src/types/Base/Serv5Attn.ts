export interface AttachmentOption {
  id: number
  servKindId?: number
  code?: string
  attnType?: string
  fileType?: string
  names?: Record<string, string | null>
  displayName?: string
  isActived?: boolean
}
