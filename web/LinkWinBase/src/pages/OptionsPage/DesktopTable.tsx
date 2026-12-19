import MultiLangText from '@shared/components/MultiLangText'
import type { ListColumn } from '@shared/components/DataList'
import type { Row } from './index'
export function desktopColumns(kind: boolean, appName: (id: number) => string): ListColumn<Row>[] {
  return [
    { key: 'id', title: 'ID', width: 56, render: (r) => r.id },
    {
      key: 'names',
      title: kind ? '类别名称' : '项目名称',
      width: 144,
      render: (r) => <MultiLangText value={r.names} mode="subtitle" empty={r.displayName} />
    },
    {
      key: 'code',
      title: '编码',
      width: 120,
      render: (r) => ('kindCode' in r ? r.kindCode : r.itemCode)
    },
    ...(kind
      ? [
          {
            key: 'appsId',
            title: '所属应用',
            width: 110,
            render: (r: Row) => ('appsId' in r ? appName(r.appsId) : null)
          }
        ]
      : []),
    { key: 'sortIndex', title: '排序', width: 70, render: (r) => r.sortIndex },
    { key: 'remark', title: '备注', render: (r) => r.remark }
  ]
}
