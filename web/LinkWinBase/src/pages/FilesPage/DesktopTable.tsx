import type { ListColumn } from '@shared/components/DataList'
import useLanguage from '@shared/i18n/useLanguage'
import type { FileRow } from '@/types/file'
import { formatUtcLocal, formatSize } from '@/resources/file'

export function useDesktopColumns(): ListColumn<FileRow>[] {
  const { ui } = useLanguage()
  return [
    { key: 'id', title: 'ID', width: 80, render: (row) => row.id },
    { key: 'fileNameO', title: '原文件名', width: 240, render: (row) => row.fileNameO },
    { key: 'bucketName', title: '存储桶', width: 140, render: (row) => row.bucketName },
    { key: 'appName', title: ui('Form.App'), width: 120, render: (row) => row.appName },
    { key: 'areaName', title: '区域', width: 100, render: (row) => row.areaName },
    { key: 'ownerKey', title: '归属', width: 120, render: (row) => row.ownerKey },
    { key: 'fileSize', title: '大小', width: 100, render: (row) => formatSize(row.fileSize) },
    {
      key: 'createTime',
      title: '创建时间',
      width: 180,
      render: (row) => formatUtcLocal(row.createTime)
    }
  ]
}
