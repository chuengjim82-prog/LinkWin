import type { ListColumn } from '@shared/components/DataList'
import useLanguage from '@shared/i18n/useLanguage'
import type { Bucket } from '@/types/file'
import { formatUtcLocal, bucketKindLabel } from '@/resources/file'

export function useDesktopColumns(): ListColumn<Bucket>[] {
  const { ui } = useLanguage()
  return [
    { key: 'id', title: 'ID', width: 80, render: (row) => row.id },
    { key: 'bucketName', title: '存储桶名称', width: 180, render: (row) => row.bucketName },
    {
      key: 'bucketKind',
      title: '存储类型',
      width: 120,
      render: (row) => bucketKindLabel(row.bucketKind)
    },
    { key: 'sortIndex', title: '排序', width: 80, render: (row) => row.sortIndex },
    { key: 'bindDomain', title: '绑定域名', width: 280, render: (row) => row.bindDomain },
    { key: 'remark', title: '备注', width: 160, render: (row) => row.remark },
    {
      key: 'isActived',
      title: ui('Button.Enable'),
      width: 80,
      render: (row) => (row.isActived === false ? ui('Form.No') : ui('Form.Yes'))
    },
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
