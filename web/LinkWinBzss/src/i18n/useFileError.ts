import useLanguage from '@shared/i18n/useLanguage'
import { ApiError } from '@/api'
import { FileRequestError } from '@/api/File/FormFile'
export default function useFileError() {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  return function fileError(error: unknown, fallback: string) {
    if (error instanceof FileRequestError)
      return error.reason === 'UploadFailed'
        ? ui('Message.UploadFailed')
        : text(`Consignee.${error.reason}`)
    return error instanceof ApiError ? error.message : fallback
  }
}
