import type { ListColumn } from '@shared/components/DataList'
import useLanguage from '@shared/i18n/useLanguage'
import type { FileArea } from '@/types/file'
import { formatUtcLocal } from '@/resources/file'

export function useDesktopColumns(): ListColumn<FileArea>[] {
  const { ui } = useLanguage()
  return [
    { key: 'id', title: 'ID', width: 80, render: (row) => row.id },
    { key: 'bucketName', title: '存储桶', width: 160, render: (row) => row.bucketName },
    { key: 'appName', title: ui('Form.App'), width: 140, render: (row) => row.appName },
    { key: 'areaName', title: '区域', width: 140, render: (row) => row.areaName },
    { key: 'ownerKey', title: '归属', width: 160, render: (row) => row.ownerKey },
    { key: 'sortIndex', title: '排序', width: 80, render: (row) => row.sortIndex },
    { key: 'remark', title: '备注', width: 180, render: (row) => row.remark },
    { key: 'creatorNic', title: '创建人', width: 120, render: (row) => row.creatorNic },
    {
      key: 'createTime',
      title: '创建时间',
      width: 180,
      render: (row) => formatUtcLocal(row.createTime)
    },
    { key: 'updaterNic', title: '更新人', width: 120, render: (row) => row.updaterNic },
    {
      key: 'updateTime',
      title: '更新时间',
      width: 180,
      render: (row) => formatUtcLocal(row.updateTime)
    }
  ]
}
