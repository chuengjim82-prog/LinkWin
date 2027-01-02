import RouteTable from './RouteTable'
import { useState } from 'react'
import { Alert, Form, Input } from 'antd'
import useQuoteText from '@/i18n/useQuoteText'
import type { ItemValues } from '@/types/Common/BjItem'
import type { InlineEdit } from './useInlineEdit'
import PricingPanel from './PricingPanel'
import tierStyles from './TierTable.module.css'
import TierTable from './TierTable'
import { applyPricing } from './useBatchPricing'

type Values = Pick<ItemValues, 'remark' | 'tiers' | 'routes'>
export default function ItemDialog<T extends ItemValues & { id: number }>({
  row,
  field,
  name,
  editor,
  close
}: {
  row: T
  field: 'tiers' | 'routes' | 'remark'
  name: string
  editor: InlineEdit<T>
  close: () => void
}) {
  const text = useQuoteText()
  const [form] = Form.useForm<Values>()
  const [failed, setFailed] = useState(false)
  const saving = !!editor.batchTask
  const pricing = field !== 'remark'
  const routed = field === 'routes'
  async function submit(values: Values) {
    if (saving) return
    const updated = pricing
      ? applyPricing(row, 'PriceMode', {
          value: routed ? 4 : 3,
          tiers: values.tiers,
          routes: values.routes
        })
      : { ...row, remark: values.remark?.trim() || '' }
    if (!pricing && updated.remark === (row.remark ?? '')) return close()
    setFailed(false)
    if (await editor.saveBatch([{ row: updated, original: row }])) close()
    else setFailed(true)
  }
  return (
    <PricingPanel
      drawer={pricing}
      title={text(routed ? 'EditRoutes' : pricing ? 'EditTiers' : 'EditNote')}
      saving={saving}
      close={close}
      save={() => form.submit()}
    >
      <Form
        className={pricing ? tierStyles.form : undefined}
        form={form}
        layout="vertical"
        disabled={saving}
        initialValues={{
          remark: row.remark,
          routes: row.routes?.length ? row.routes : [{ cityStationId: 0 }],
          tiers: row.tiers.length ? row.tiers : [{ begQty: 1 }]
        }}
        onFinish={(values) => void submit(values)}
      >
        <p className={pricing ? tierStyles.name : undefined}>{name}</p>
        {routed ? (
          <RouteTable />
        ) : pricing ? (
          <TierTable />
        ) : (
          <Form.Item name="remark" noStyle>
            <Input.TextArea
              autoFocus
              aria-label={text('Remark')}
              showCount
              maxLength={255}
              autoSize={{ minRows: 3, maxRows: 6 }}
              placeholder={text('PriceNote')}
            />
          </Form.Item>
        )}
        {failed && <Alert type="error" title={text('SaveItemFailed')} />}
      </Form>
    </PricingPanel>
  )
}
