import { useMemo, useState, type ReactNode, type Ref } from 'react'
import { Button, DatePicker, Input, Select } from 'antd'
import { FilterOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import useMediaQuery from '@shared/components/useMediaQuery'
import { useAutoSearch } from '@shared/hooks/useAutoSearch'
import type {
  Options,
  SeaFilters as Filters,
  SeaSearch,
  SeaCounts,
  SeaSelection,
  StatusDef
} from '@/types/seaOrder'
import { option } from './model'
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
  actions: (pending: boolean) => ReactNode
}

function OrderDates({
  value,
  onChange
}: {
  value: Filters
  onChange: (dates: Pick<Filters, 'start' | 'end'>) => void
}) {
  const { tr, ui, label } = useSeaText()
  const mobile = useMediaQuery('(max-width: 767px)')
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
  actions
}: Props) {
  const { ui, tr, label } = useSeaText()
  const narrow = useMediaQuery('(max-width: 374px)')
  const [draft, setDraft] = useState<Filters>({})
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
  const active =
    choices.filter(([key]) => draft[key] != null).length + Number(!!(draft.start || draft.end))
  const numbers = draft.numbers?.trim() || undefined
  const tooMany =
    numbers &&
    new Set(
      numbers
        .split(/[,，\r\n]/)
        .map((n) => n.trim())
        .filter(Boolean)
    ).size > 500
  const auto = useAutoSearch(() => submit(draft))

  // 直接点状态时使用当前输入，避免尚未到期的自动查询随后把用户切回旧待办。
  function submit(next: Filters, selection?: SeaSelection) {
    auto.cancel()
    if (tooMany && next.numbers) return
    const changed = next.servTypeId !== query.servTypeId || next.servNameId !== query.servNameId
    const status = query.status
    const current: SeaSelection =
      changed || query.scope === 'all'
        ? { status, scope: 'all' }
        : { status, scope: query.scope, code: query.code }
    onSearch({
      ...next,
      numbers: next.numbers?.trim() || undefined,
      ...(selection ?? current),
      page: 1,
      size: query.size
    })
  }
  function apply(part: Filters) {
    const next = { ...draft, ...part }
    setDraft(next)
    submit(next)
  }
  function reset() {
    setDraft({})
    submit({}, { scope: 'all', status: query.status })
  }
  const strip = {
    tabs,
    counts,
    selection: query,
    onSelect: (selection: SeaSelection) => submit(draft, selection)
  }
  const numberLabel = tr(
    'NumberSearch',
    '订单号 / 提单号 / 柜号',
    'Order / B/L / container',
    'رقم الطلب أو البوليصة أو الحاوية'
  )
  const hint = tr(
    'NumberHint',
    '多个编号用逗号或换行分隔，最多 500 个。按 Shift + Enter 换行。',
    'Separate up to 500 numbers with commas or line breaks',
    'افصل بين الأرقام بفاصلة أو سطر جديد، بحد أقصى 500 رقم'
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
        <StatusStrip primary {...strip} />
        <StatusStrip {...strip} />
        <form
          className={styles.filters}
          onSubmit={(event) => {
            event.preventDefault()
            submit(draft)
          }}
        >
          <Input.TextArea
            className={styles.numbers}
            {...auto.composition}
            value={draft.numbers ?? ''}
            onChange={(event) => {
              setDraft({ ...draft, numbers: event.target.value })
              auto.schedule(event.target.value)
            }}
            onPressEnter={(event) => {
              if (event.shiftKey || event.nativeEvent.isComposing) return
              event.preventDefault()
              submit(draft)
            }}
            allowClear
            autoSize={{ minRows: 1, maxRows: 3 }}
            aria-label={numberLabel}
            title={hint}
            aria-description={hint}
            aria-invalid={!!tooMany}
            placeholder={
              narrow ? tr('ShortNumbers', '订单/提单/柜号', 'Numbers', 'أرقام البحث') : numberLabel
            }
            status={tooMany ? 'error' : undefined}
          />
          <div className={styles.extra} data-expanded={expanded}>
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
            <OrderDates value={draft} onChange={apply} />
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
            <Button
              className={styles.more}
              aria-label={toggle}
              aria-expanded={expanded}
              title={toggle}
              type={expanded || active ? 'primary' : 'default'}
              icon={<FilterOutlined />}
              onClick={() => setExpanded(!expanded)}
            >
              {active || null}
            </Button>
          </div>
          {tooMany && (
            <span className={styles.issue} role="alert">
              {tr(
                'TooManyNumbers',
                '每次最多查询 500 个不同编号，请分批查询。',
                'Search up to 500 distinct numbers at a time.',
                'يمكن البحث عن 500 رقم مختلف كحد أقصى في كل مرة.'
              )}
            </span>
          )}
        </form>
        <div className={styles.actions}>{actions(numbers !== query.numbers)}</div>
      </div>
    </section>
  )
}
