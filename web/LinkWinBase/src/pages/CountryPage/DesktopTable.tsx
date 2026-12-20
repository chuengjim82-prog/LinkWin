import type { ListColumn } from '@shared/components/DataList'
import type { CountryDto } from '@/types/bzss'
import MultiLangText from '@shared/components/MultiLangText'
export const desktopColumns: ListColumn<CountryDto>[] = [
  { key: 'id', title: 'ID', width: 70, render: (row) => row.id },
  { key: 'code2', title: '二字码', width: 88, render: (row) => row.code2 },
  { key: 'code3', title: '三字码', width: 88, render: (row) => row.code3 },
  {
    key: 'names',
    title: '名称',
    width: 240,
    render: (row) => (
      <MultiLangText value={row.names ?? {}} mode="subtitle" empty={row.displayName} />
    )
  },
  { key: 'currency', title: '币种', width: 100, render: (row) => row.currency },
  { key: 'timeZone', title: '时区', width: 84, render: (row) => row.timeZone },
  { key: 'remark', title: '备注', width: 200, render: (row) => row.remark }
]
