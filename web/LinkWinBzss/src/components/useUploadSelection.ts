import { useState } from 'react'
import useFilePicker from '@shared/useFilePicker'

export const attachmentFormats =
  '.pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.gif,.webp,.bmp,image/*'

export default function useUploadSelection<T>() {
  const [selection, setSelection] = useState<{ target: T; file: File }>()
  const { pick, inputProps } = useFilePicker<T>(
    (file, target) => setSelection({ target, file }),
    attachmentFormats
  )
  return { pick, inputProps, selection, clear: () => setSelection(undefined) }
}
