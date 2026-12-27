import { seaText } from '@/i18n/seaText'
import { attachmentName } from './model'
import { message } from 'antd'
import { fetchFormFileContent } from '@/api/File/FormFile'
import type { Row } from './model'

export async function downloadAttachment(r: Row) {
  try {
    const { blob } = await fetchFormFileContent(Number(r.FormFileId))
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = String(r.FileNameO || r.FileNameN || attachmentName(r))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 30000)
  } catch (e) {
    message.error(e instanceof Error ? e.message : seaText('DownloadError'))
  }
}
