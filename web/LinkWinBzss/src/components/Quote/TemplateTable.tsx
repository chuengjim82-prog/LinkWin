import useQuoteText from '@/i18n/useQuoteText'
import useLanguage from '@shared/i18n/useLanguage'
import { hasTemplateItems } from '@/api/FinsCg/BjTplInfo'
import type { PurchaseTemplate } from '@/types/FinsCg/BjTplInfo'
import type { Field } from './fields'
import InfoTable, { type InfoTableProps } from './InfoTable'
import useServiceFields from './useServiceFields'

export default function TemplateTable(props: InfoTableProps<PurchaseTemplate>) {
  const { ui } = useLanguage()
  const text = useQuoteText()
  const service = useServiceFields(props, hasTemplateItems)
  const fields: Field<PurchaseTemplate>[] = [
    { key: 'bjCode', title: text('TemplateCode'), kind: 'text', max: 50, width: 170 },
    { key: 'bjName', title: text('TemplateName'), kind: 'text', max: 250, width: 210 },
    ...service.fields,
    { key: 'isActived', title: ui('Button.Enable'), kind: 'switch', width: 76 },
    { key: 'remark', title: text('Remark'), kind: 'remark', max: 255, width: 200 }
  ]
  return <InfoTable {...props} fields={fields} />
}
