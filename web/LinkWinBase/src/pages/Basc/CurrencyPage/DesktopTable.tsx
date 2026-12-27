import type { ListColumn } from '@shared/components/DataList'
import type { CurrencyDto } from '@/types/Basc/Currency'
import MultiLangText from '@shared/components/MultiLangText'
export const desktopColumns: ListColumn<CurrencyDto>[] = [
  { key: 'id', title: 'ID', width: 70, render: (row) => row.id },
  { key: 'code', title: '代码', width: 100, render: (row) => row.code },
  {
    key: 'names',
    title: '名称',
    width: 240,
    render: (row) => (
      <MultiLangText value={row.names ?? {}} mode="subtitle" empty={row.displayName} />
    )
  },
  { key: 'symbol', title: '符号', width: 88, render: (row) => row.symbol },
  { key: 'remark', title: '备注', width: 200, render: (row) => row.remark }
]
