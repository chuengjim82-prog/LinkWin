import type { ListColumn } from '@shared/components/DataList'
import useLanguage from '@shared/i18n/useLanguage'
import type { Bucket } from '@/types/File/File'
import { formatUtcLocal, bucketKindOptions } from '@/resources/file'

export function useDesktopColumns(): ListColumn<Bucket>[] {
  const {
    ui,
    base,
    reference: { text }
  } = useLanguage()
  const locale = base === 'ar' ? 'ar' : base === 'en' ? 'en' : 'zh-CN'
  const kinds = bucketKindOptions(text)
  return [
    { key: 'id', title: 'ID', width: 80, render: (row) => row.id },
    { key: 'bucketName', title: text('Bucket.Name'), width: 180, render: (row) => row.bucketName },
    {
      key: 'bucketKind',
      title: text('Bucket.Kind'),
      width: 120,
      render: (row) =>
        kinds.find((item) => item.value === row.bucketKind)?.label ?? row.bucketKind ?? ''
    },
    { key: 'sortIndex', title: text('File.Sort'), width: 80, render: (row) => row.sortIndex },
    {
      key: 'bindDomain',
      title: text('Bucket.Domain'),
      width: 280,
      render: (row) => row.bindDomain
    },
    { key: 'remark', title: text('File.Remark'), width: 160, render: (row) => row.remark },
    {
      key: 'isActived',
      title: ui('Button.Enable'),
      width: 80,
      render: (row) => (row.isActived === false ? ui('Form.No') : ui('Form.Yes'))
    },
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
