import type { ListColumn } from '@shared/components/DataList'
import useLanguage from '@shared/i18n/useLanguage'
import type { FileRow } from '@/types/File/File'
import { formatUtcLocal, formatSize } from '@/resources/file'

export function useDesktopColumns(): ListColumn<FileRow>[] {
  const {
    ui,
    base,
    reference: { text }
  } = useLanguage()
  const locale = base === 'ar' ? 'ar' : base === 'en' ? 'en' : 'zh-CN'
  return [
    { key: 'id', title: 'ID', width: 80, render: (row) => row.id },
    { key: 'fileNameO', title: text('File.Name'), width: 240, render: (row) => row.fileNameO },
    { key: 'bucketName', title: text('Bucket.Title'), width: 140, render: (row) => row.bucketName },
    { key: 'appName', title: ui('Form.App'), width: 120, render: (row) => row.appName },
    { key: 'areaName', title: text('File.Area'), width: 100, render: (row) => row.areaName },
    { key: 'ownerKey', title: text('File.Owner'), width: 120, render: (row) => row.ownerKey },
    {
      key: 'fileSize',
      title: text('File.Size'),
      width: 100,
      render: (row) => formatSize(row.fileSize)
    },
    {
      key: 'createTime',
      title: text('File.Created'),
      width: 180,
      render: (row) => formatUtcLocal(row.createTime, locale)
    }
  ]
}
