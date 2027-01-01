import { seaText } from '@/i18n/seaText'
import { useId, useMemo, useState, type ReactNode, type Ref } from 'react'
import { Button, DatePicker, Input, Select } from 'antd'
import {
  DownOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  UpOutlined
} from '@ant-design/icons'
import dayjs from 'dayjs'
import { useFunctionAccess } from '@shared/useFunctionAccess'
import useMediaQuery from '@shared/components/useMediaQuery'
import { useAutoSearch } from '@shared/hooks/useAutoSearch'
import type {
  Options,
  SeaFilters as Filters,
  SeaSearch,
  SeaCounts,
  SeaSelection,
  StatusDef
} from '@/types/Order/SeaOrder'
import { option, orderDetails } from './model'
import StatusStrip from './StatusStrip'
import useSeaText from './useSeaText'
import styles from './SeaFilters.module.css'

type Props = {
  options: Options
  tabs: StatusDef[]
  query: SeaSearch
  queryRef: Ref<HTMLButtonElement>
  counts?: Partial<SeaCounts>
  onSearch: (query: SeaSearch) => void
  onCreate: () => void
  draft: Filters
  onDraftChange: (value: Filters) => void
  mobileActions: ReactNode
}

const maxNumbers = 500

function numberCount(value: string) {
  return new Set(value.split(/[\s,，;；、،؛]+/).filter(Boolean)).size
}

function OrderDates({
  mobile,
  value,
  onChange
}: {
  mobile: boolean
  value: Filters
  onChange: (dates: Pick<Filters, 'start' | 'end'>) => void
}) {
  const { tr, ui, label } = useSeaText()
  const start = value.start ? dayjs(value.start) : null
  const end = value.end ? dayjs(value.end) : null
  const format = 'YYYY-MM-DD'
  const from = tr('OrderStart', '订单开始日期', 'Order date from', 'تاريخ الطلب من')
  const to = ui('Form.EndDate')
  if (mobile) {
    return (
      <div className={styles.dates} aria-label={label('OrderDate')}>
        <DatePicker
          aria-label={from}
          placeholder={label('OrderDate')}
          inputReadOnly
          value={start}
          maxDate={end ?? undefined}
          onChange={(date) => onChange({ start: date?.format(format) })}
        />
        <DatePicker
          aria-label={to}
          placeholder={to}
          inputReadOnly
          value={end}
          minDate={start ?? undefined}
          onChange={(date) => onChange({ end: date?.format(format) })}
        />
      </div>
    )
  }
  return (
    <DatePicker.RangePicker
      className={styles.dates}
      aria-label={label('OrderDate')}
      value={[start, end]}
      allowEmpty={[true, true]}
      placeholder={[label('OrderDate'), to]}
      onChange={(dates) =>
        onChange({
          start: dates?.[0]?.format(format),
          end: dates?.[1]?.format(format)
        })
      }
    />
  )
}

export default function SeaFilters({
  options,
  query,
  queryRef,
  tabs,
  counts,
  onSearch,
  onCreate,
  draft,
  onDraftChange,
  mobileActions
}: Props) {
  const { ui, tr, label, t } = useSeaText()
  const can = useFunctionAccess()
  const extraId = useId()
  const mobile = useMediaQuery('(max-width: 767px)')
  const [expanded, setExpanded] = useState(false)
  // 不在每次编辑批量编号时重新映射完整的客户和口岸清单。
  const choices = useMemo(
    () =>
      [
        ['customerId', 'CustomerName', options.customers.map(option)],
        ['customsPortId', 'CustomsPortId', options.ports.map(option)],
        ['servTypeId', 'ServTypeName', options.types.map(option)],
        ['servNameId', 'ServName', options.products.map(option)]
      ] as const,
    [options]
  )
  const hasBoxes = orderDetails(options, draft.servTypeId).box
  const active =
    choices.filter(([key]) => draft[key] != null).length +
    Number(!!(draft.start || draft.end)) +
    Number(!!draft.containerNumbers?.trim())
  const fields = [
    [
      'numbers',
      tr('OrderBillNumbers', '订单号 / 提单号', 'Order no. / B/L no.', 'رقم الطلب / البوليصة')
    ],
    ['containerNumbers', label('ContainerNo')]
  ] as const
  const invalid = fields.filter(([key]) => numberCount(draft[key] ?? '') > maxNumbers)
  function search(next: Filters, selection?: SeaSelection) {
    if (fields.some(([key]) => numberCount(next[key] ?? '') > maxNumbers)) return
    const changed = next.servTypeId !== query.servTypeId || next.servNameId !== query.servNameId
    const status = query.status
    const current: SeaSelection =
      changed || query.scope === 'all'
        ? { status, scope: 'all' }
        : { status, scope: query.scope, code: query.code }
    onSearch({
      ...next,
      numbers: next.numbers?.trim() || undefined,
      containerNumbers: orderDetails(options, next.servTypeId).box
        ? next.containerNumbers?.trim() || undefined
        : undefined,
      ...(selection ?? current),
      page: 1,
      size: query.size
    })
  }
  const auto = useAutoSearch(() => search(draft))

  function changeNumbers(key: 'numbers' | 'containerNumbers', value: string) {
    onDraftChange({ ...draft, [key]: value })
    auto.schedule(value)
  }

  // 直接点状态时使用当前输入，避免尚未到期的自动查询随后把用户切回旧待办。
  function submit(next: Filters, selection?: SeaSelection) {
    auto.cancel()
    search(next, selection)
  }
  function apply(part: Filters) {
    const next = { ...draft, ...part }
    if (!orderDetails(options, next.servTypeId).box) next.containerNumbers = undefined
    onDraftChange(next)
    submit(next)
  }
  function reset() {
    onDraftChange({})
    submit({}, { scope: 'all', status: query.status })
  }
  const strip = {
    tabs,
    counts,
    selection: query,
    onSelect: (selection: SeaSelection) => submit(draft, selection)
  }
  const create = t(
    'Common.Menu',
    'bzss.sea-orders.new',
    tr('Create', seaText('NewOrder'), 'New sea order', 'طلب بحري جديد')
  )

  const hint = tr(
    'BatchNumberHint',
    '每框最多 500 个编号，用换行、逗号、分号或空格分隔。',
    'Up to 500 numbers per field. Separate with line breaks, commas, semicolons or spaces.',
    'حتى 500 رقم لكل حقل. افصل بينها بأسطر جديدة أو فواصل أو فواصل منقوطة أو مسافات.'
  )
  const toggle = expanded
    ? tr('CollapseFilters', '收起筛选', 'Hide filters', 'إخفاء عوامل التصفية')
    : tr('ExpandFilters', '展开筛选', 'Show filters', 'عرض عوامل التصفية')
  return (
    <section
      className={styles.panel}
      aria-label={tr('Query', '海运订单查询', 'Sea order search', 'البحث في طلبات الشحن البحري')}
    >
      <div className={styles.controls}>
        <StatusStrip
          {...strip}
          actions={mobile && <div className={styles.actions}>{mobileActions}</div>}
        />
        <form
          className={styles.filters}
          data-expanded={expanded}
          onSubmit={(event) => {
            event.preventDefault()
            submit(draft)
          }}
        >
          {!expanded && (
            <Input
              {...auto.composition}
              value={draft.numbers?.replace(/[\r\n]/g, ' ') ?? ''}
              onChange={(event) => changeNumbers('numbers', event.target.value)}
              onPaste={(event) => {
                const text = event.clipboardData.getData('text').replace(/\r\n?/g, '\n')
                if (!text.includes('\n')) return
                // 单行框会丢失换行分隔符。保留原始批量文本，展开时仍可逐行编辑。
                event.preventDefault()
                const input = event.currentTarget
                const value = draft.numbers ?? ''
                const start = input.selectionStart ?? value.length
                const end = input.selectionEnd ?? start
                changeNumbers('numbers', value.slice(0, start) + text + value.slice(end))
                const caret = start + text.length
                queueMicrotask(() => input.setSelectionRange(caret, caret))
              }}
              allowClear
              aria-label={fields[0][1]}
              placeholder={fields[0][1]}
              title={hint}
              aria-description={hint}
              aria-invalid={invalid.some(([key]) => key === 'numbers')}
            />
          )}
          <div id={extraId} className={styles.extra} hidden={!expanded}>
            {expanded &&
              fields
                .filter(([key]) => hasBoxes || key !== 'containerNumbers')
                .map(([key, name]) => (
                  <div className={styles.numbers} data-wide={!hasBoxes} key={key}>
                    <Input.TextArea
                      {...auto.composition}
                      value={draft[key] ?? ''}
                      onChange={(event) => changeNumbers(key, event.target.value)}
                      allowClear
                      count={{ max: maxNumbers, strategy: numberCount, show: true }}
                      classNames={{ count: styles.count, textarea: styles.textarea }}
                      aria-label={name}
                      title={hint}
                      aria-description={hint}
                      aria-invalid={invalid.some(([field]) => field === key)}
                      placeholder={name}
                    />
                  </div>
                ))}
            {choices.map(([key, field, rows]) => (
              <Select<number>
                key={key}
                aria-label={label(field)}
                placeholder={
                  field === 'CustomsPortId'
                    ? tr('PortFilter', '清关口岸', 'Port', 'منفذ التخليص')
                    : label(field)
                }
                allowClear
                showSearch={{ optionFilterProp: 'label' }}
                popupMatchSelectWidth={key === 'customerId' ? 288 : 240}
                value={draft[key]}
                onChange={(value) => apply({ [key]: value })}
                options={rows}
              />
            ))}
            <OrderDates mobile={mobile} value={draft} onChange={apply} />
          </div>
          <div className={styles.buttons}>
            <Button
              ref={queryRef}
              data-action="query"
              htmlType="submit"
              type="primary"
              aria-label={ui('Button.Search')}
              title={ui('Button.Search')}
              icon={<SearchOutlined />}
            >
              <span className={styles.caption}>{ui('Button.Search')}</span>
            </Button>
            <Button aria-label={ui('Button.Reset')} title={ui('Button.Reset')} onClick={reset}>
              <ReloadOutlined className={styles.resetIcon} />
              <span className={styles.caption}>{ui('Button.Reset')}</span>
            </Button>
            {can('create') && (
              <>
                <span className={styles.divider} aria-hidden />
                <Button
                  type="primary"
                  data-action="create"
                  htmlType="button"
                  aria-label={create}
                  title={create}
                  icon={<PlusOutlined />}
                  onClick={onCreate}
                >
                  <span className={styles.createCaption}>{ui('Button.Create')}</span>
                </Button>
              </>
            )}
            <Button
              className={styles.more}
              htmlType="button"
              aria-label={toggle}
              aria-controls={extraId}
              aria-expanded={expanded}
              title={toggle}
              type="link"
              onClick={() => setExpanded(!expanded)}
            >
              <span className={styles.toggleCaption}>
                {ui(expanded ? 'Button.FoldSection' : 'Button.ShowSection')}
              </span>
              {!expanded && active ? ' (' + active + ')' : ''}
              {expanded ? <UpOutlined aria-hidden /> : <DownOutlined aria-hidden />}
            </Button>
          </div>
          {invalid.length > 0 && (
            <span className={styles.issue} role="alert">
              {invalid.map(([, name]) => name).join(' / ')}
              {' · '}
              {tr(
                'TooManyBatchNumbers',
                '每个查询框最多输入 500 个不同编号，请分批查询。',
                'Search up to 500 distinct numbers per field.',
                'يمكن البحث عن 500 رقم مختلف لكل حقل.'
              )}
            </span>
          )}
        </form>
      </div>
    </section>
  )
}
