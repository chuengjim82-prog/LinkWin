import type { ListColumn } from '@shared/components/DataList'
import useLanguage from '@shared/i18n/useLanguage'
import type { FileArea } from '@/types/File/File'
import { formatUtcLocal } from '@/resources/file'

export function useDesktopColumns(): ListColumn<FileArea>[] {
  const {
    ui,
    base,
    reference: { text }
  } = useLanguage()
  const locale = base === 'ar' ? 'ar' : base === 'en' ? 'en' : 'zh-CN'
  return [
    { key: 'id', title: 'ID', width: 80, render: (row) => row.id },
    { key: 'bucketName', title: text('Bucket.Title'), width: 160, render: (row) => row.bucketName },
    { key: 'appName', title: ui('Form.App'), width: 140, render: (row) => row.appName },
    { key: 'areaName', title: text('File.Area'), width: 140, render: (row) => row.areaName },
    { key: 'ownerKey', title: text('File.Owner'), width: 160, render: (row) => row.ownerKey },
    { key: 'sortIndex', title: text('File.Sort'), width: 80, render: (row) => row.sortIndex },
    { key: 'remark', title: text('File.Remark'), width: 180, render: (row) => row.remark },
    { key: 'creatorNic', title: text('File.Creator'), width: 120, render: (row) => row.creatorNic },
    {
      key: 'createTime',
      title: text('File.Created'),
      width: 180,
      render: (row) => formatUtcLocal(row.createTime, locale)
    },
    { key: 'updaterNic', title: text('File.Updater'), width: 120, render: (row) => row.updaterNic },
    {
      key: 'updateTime',
      title: text('File.Updated'),
      width: 180,
      render: (row) => formatUtcLocal(row.updateTime, locale)
    }
  ]
}
