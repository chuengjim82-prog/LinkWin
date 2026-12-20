import type { ListColumn } from '@shared/components/DataList'
import type { CityDto } from '@/types/bzss'
import MultiLangText from '@shared/components/MultiLangText'
export const desktopColumns: ListColumn<CityDto>[] = [
  { key: 'id', title: 'ID', width: 70, render: (row) => row.id },
  {
    key: 'names',
    title: '名称',
    width: 250,
    render: (row) => (
      <MultiLangText value={row.names ?? {}} mode="subtitle" empty={row.displayName} />
    )
  },
  { key: 'nameLc', title: '本地名', width: 160, render: (row) => row.nameLc },
  { key: 'countryId', title: '国家', width: 100, render: (row) => row.countryId },
  { key: 'remark', title: '备注', width: 200, render: (row) => row.remark }
]
