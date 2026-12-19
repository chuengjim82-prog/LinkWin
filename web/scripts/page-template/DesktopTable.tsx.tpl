import type { ListColumn } from '@shared/components/DataList'
import type { Row } from './index'

export const desktopColumns: ListColumn<Row>[] = [
  { key: 'name', title: '名称', render: row => row.name },
]
