import useLanguage from '@shared/i18n/useLanguage'
import type { ListColumn } from '@shared/components/DataList'
import type { ParameterRow } from '@/types/Basc/Parameter'

export function useDesktopColumns(appName: (id: number) => string): ListColumn<ParameterRow>[] {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  return [
    { key: 'appsId', title: text('Parameter.App'), width: 130, render: (r) => appName(r.appsId) },
    { key: 'paramCode', title: text('Parameter.Code'), width: 180, render: (r) => r.paramCode },
    { key: 'paramName', title: text('Parameter.Name'), width: 180, render: (r) => r.paramName },
    { key: 'paramValue', title: text('Parameter.Value'), width: 200, render: (r) => r.paramValue },
    { key: 'paramType', title: text('Parameter.Type'), width: 120, render: (r) => r.paramType },
    {
      key: 'isSysParam',
      title: text('Parameter.BuiltIn'),
      width: 100,
      render: (r) => (r.isSysParam ? ui('Form.Yes') : ui('Form.No'))
    },
    { key: 'sortIndex', title: text('Parameter.Sort'), width: 80, render: (r) => r.sortIndex },
    { key: 'remark', title: text('Parameter.Remark'), render: (r) => r.remark }
  ]
}
