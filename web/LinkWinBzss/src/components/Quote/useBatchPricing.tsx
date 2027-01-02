import RouteTable from './RouteTable'
import { ItemSelection } from './ItemSelection'
import { useState, useContext } from 'react'
import { Alert, Button, Checkbox, Form, Select, message } from 'antd'
import { EditOutlined } from '@ant-design/icons'
import useLanguage from '@shared/i18n/useLanguage'
import useQuoteText from '@/i18n/useQuoteText'
import type { ItemValues, BjItem3Qty, BjItem4Dlv } from '@/types/Common/BjItem'
import type { InlineEdit } from './useInlineEdit'
import usePricingOptions from './usePricingOptions'
import PricingPanel from './PricingPanel'
import tierStyles from './TierTable.module.css'
import TierTable from './TierTable'
import styles from './InlineCells.module.css'

type Item = ItemValues & { id: number }
type Target = 'RecMethod' | 'PriceMode'
type Input = { value: number; tiers?: BjItem3Qty[]; routes?: BjItem4Dlv[] }

export function applyPricing<T extends Item>(row: T, target: Target, input: Input): T {
  if (target === 'RecMethod' && row.recMethod === input.value) return row
  const mode = target === 'RecMethod' ? (input.value === 1 ? 1 : 2) : input.value
  if (mode !== 3 && mode !== 4 && row.priceMode === mode) return row
  return {
    ...row,
    recMethod: mode === 1 ? 1 : 2,
    priceMode: mode,
    price: 0,
    routes: mode === 4 ? (input.routes ?? []) : [],
    tiers: mode === 3 ? (input.tiers ?? []) : []
  }
}

export default function useBatchPricing<T extends Item>(
  rows: T[],
  editor: InlineEdit<T>,
  blocked: boolean
) {
  const text = useQuoteText()
  const { ui } = useLanguage()
  const selection = useContext(ItemSelection)
  const [target, setTarget] = useState<Target>()
  const [failedId, setFailedId] = useState<number>()
  const [form] = Form.useForm<Input>()
  const value = Form.useWatch('value', form)
  const options = usePricingOptions()
  if (!selection) throw new Error('Missing ItemSelection')
  const [ids, setIds] = selection
  const selected = new Set(ids)
  const items = rows.filter((row) => selected.has(row.id))
  const saving = !!editor.batchTask
  const disabled = blocked || saving
  const label = target && text(target)
  function close() {
    setTarget(undefined)
    setFailedId(undefined)
  }
  function header(key: Target) {
    return (
      <button
        type="button"
        className={styles.batchHeader}
        aria-label={text('BatchTitle', { field: text(key) })}
        disabled={disabled}
        onClick={() => {
          if (!items.length) return void message.info(text('PickLines'))
          editor.run(() => setTarget(key))
        }}
      >
        {text(key)}
        <EditOutlined aria-hidden />
      </button>
    )
  }
  async function submit(input: Input) {
    if (!target || disabled || !items.length) return
    const changes = items
      .map((original) => ({ original, row: applyPricing(original, target, input) }))
      .filter((change) => change.row !== change.original)
    setFailedId(undefined)
    let completed = 0
    const ok = await editor.saveBatch(changes, () => {
      completed++
    })
    if (!ok) {
      const remaining = changes.slice(completed).map((change) => change.row.id)
      setIds(remaining)
      setFailedId(remaining[0])
      return
    }
    close()
    message.success(ui('Message.Saved'))
  }
  const count = items.length
  const hint =
    value === 1
      ? 'BatchActual'
      : target === 'RecMethod'
        ? 'BatchCharge'
        : value === 4
          ? 'BatchRoute'
          : value === 3
            ? 'BatchTier'
            : 'BatchFixed'
  return {
    options,
    header,
    selectionColumn: {
      width: 44,
      header: (
        <Checkbox
          aria-label={text('SelectLines')}
          disabled={disabled || !rows.length}
          checked={count > 0 && count === rows.length}
          indeterminate={count > 0 && count < rows.length}
          onChange={(e) => setIds(e.target.checked ? rows.map((row) => row.id) : [])}
        />
      ),
      render: (row: T) => (
        <Checkbox
          aria-label={text('SelectLine', { id: row.id })}
          disabled={disabled}
          checked={selected.has(row.id)}
          onChange={(e) =>
            setIds((current) =>
              e.target.checked ? [...current, row.id] : current.filter((id) => id !== row.id)
            )
          }
        />
      )
    },
    modal: target && (
      <PricingPanel
        drawer={target === 'PriceMode'}
        title={text('BatchTitle', { field: label ?? '' })}
        saving={saving}
        close={close}
        save={() => form.submit()}
        disabled={disabled || !count || options.loading || options.failed || !value}
      >
        <Form
          className={target === 'PriceMode' ? tierStyles.form : undefined}
          form={form}
          layout="vertical"
          disabled={saving}
          clearOnDestroy
          onFinish={(values) => void submit(values)}
        >
          <Form.Item
            name="value"
            label={label}
            rules={[{ required: true }]}
            extra={text('BatchCount', { count })}
          >
            <Select
              options={target === 'RecMethod' ? options.methods : options.modes}
              loading={options.loading}
            />
          </Form.Item>
          {options.failed && (
            <Alert
              type="error"
              title={text('ReferencesFailed')}
              action={<Button onClick={options.retry}>{ui('Button.TryAgain')}</Button>}
            />
          )}
          {!!value && <Alert type="warning" showIcon title={text(hint)} />}
          {target === 'PriceMode' && value === 3 && <TierTable />}
          {target === 'PriceMode' && value === 4 && <RouteTable />}
          {failedId && <Alert type="error" title={text('BatchError', { id: failedId })} />}
        </Form>
      </PricingPanel>
    )
  }
}
