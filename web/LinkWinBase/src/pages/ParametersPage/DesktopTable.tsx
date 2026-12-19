import type { ListColumn } from '@shared/components/DataList'
import type { ParameterRow } from '@/api/parameters'
export function desktopColumns(appName: (id: number) => string): ListColumn<ParameterRow>[] {
  return [
    { key: 'appsId', title: '所属应用', width: 130, render: (r) => appName(r.appsId) },
    { key: 'paramCode', title: '参数编码', width: 180, render: (r) => r.paramCode },
    { key: 'paramName', title: '参数名称', width: 180, render: (r) => r.paramName },
    { key: 'paramValue', title: '参数值', width: 200, render: (r) => r.paramValue },
    { key: 'paramType', title: '参数类型', width: 120, render: (r) => r.paramType },
    {
      key: 'isSysParam',
      title: '系统内置',
      width: 100,
      render: (r) => (r.isSysParam ? '是' : '否')
    },
    { key: 'sortIndex', title: '排序', width: 80, render: (r) => r.sortIndex },
    { key: 'remark', title: '备注', render: (r) => r.remark }
  ]
}
