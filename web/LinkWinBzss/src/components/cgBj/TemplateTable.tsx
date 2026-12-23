import useLanguage from '@shared/i18n/useLanguage'
import { hasTemplateItems } from '@/api/cgBjTemplate'
import type { PurchaseTemplate } from '@/types/cgBjTemplate'
import type { Field } from './fields'
import InfoTable, { type InfoTableProps } from './InfoTable'
import useServiceFields from './useServiceFields'

export default function TemplateTable(props: InfoTableProps<PurchaseTemplate>) {
  const { ui } = useLanguage()
  const service = useServiceFields(props, hasTemplateItems)
  const fields: Field<PurchaseTemplate>[] = [
    { key: 'bjCode', title: '模板单号', kind: 'text', max: 50, width: 170 },
    { key: 'bjName', title: '模板名称', kind: 'text', max: 250, width: 210 },
    ...service.fields,
    { key: 'isActived', title: ui('Button.Enable'), kind: 'switch', width: 76 },
    { key: 'remark', title: '备注', kind: 'remark', max: 255, width: 200 }
  ]
  return <InfoTable {...props} fields={fields} />
}
