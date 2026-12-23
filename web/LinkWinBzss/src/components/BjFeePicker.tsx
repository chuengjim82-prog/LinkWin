import { useState, type ReactNode } from 'react'
import { Alert, Button, Select, Tabs } from 'antd'
import { uniqueQuoteFees } from '@/api/feeItemX'
import styles from './BjFeeFields.module.css'
import useFeeName from './useFeeName'
import FeePicker from '@/pages/FeeItemXPage/FeePicker'
import useQuoteFees, { type FeeChoice, type FeeScope } from './useQuoteFees'

type Props = {
  scope: FeeScope
  optionsNotice?: ReactNode
  products: { id: number; displayName: string }[]
  saving: boolean
  onConfirm: (items: FeeChoice[], servNameId: number) => void
  onCancel: () => void
}
export default function BjFeePicker({
  scope,
  products,
  saving,
  onConfirm,
  onCancel,
  optionsNotice
}: Props) {
  const { rows, options, error, retry } = useQuoteFees(scope)
  const [ids, setIds] = useState<number[]>([])
  const [product, setProduct] = useState<number>()
  const productId = products.length === 1 ? products[0].id : product
  const [service, setService] = useState('all')
  const { feeName } = useFeeName()
  const services = new Map((rows ?? []).map((row) => [row.servItemId, row]))
  const tabs = [...services.values()]
    .sort(
      (a, b) =>
        (a.servItemIndex ?? Infinity) - (b.servItemIndex ?? Infinity) || a.servItemId - b.servItemId
    )
    .map((row) => ({
      key: String(row.servItemId),
      label: row.servItemId
        ? feeName({
            id: row.servItemId,
            names: row.servItemNames,
            displayName: row.servItemDisplayName
          }) ||
          row.servItemCode ||
          '#' + row.servItemId
        : '未指定'
    }))
  const filtered =
    service === 'all' ? rows : rows?.filter((row) => String(row.servItemId) === service)
  const visible = filtered && uniqueQuoteFees(filtered, scope.typeId)
  const labels = new Map(tabs.map((tab) => [tab.key, tab.label]))
  const feeServices = new Map<number, Set<string>>()
  for (const row of filtered ?? []) {
    const names = feeServices.get(row.feeItemId) ?? new Set<string>()
    names.add(labels.get(String(row.servItemId)) ?? '未指定')
    feeServices.set(row.feeItemId, names)
  }
  const checked = new Set(ids)
  const chosen = options.filter((item) => checked.has(item.value))
  const invalid = chosen.find((item) => !item.unit.trim() || item.unit.length > 50)
  return (
    <FeePicker
      compact
      title="选择费用项目"
      baseId={scope.typeId}
      options={visible?.map((row) => ({
        id: row.feeItemId,
        displayName: row.feeItemDisplayName,
        names: row.feeItemNames,
        feeUnitDisplayName: row.feeUnitDisplayName,
        feeUnitNames: row.feeUnitNames,
        isActived: !!row.feeItemIsActived,
        isBuy: row.isBuy,
        isSale: row.isSale,
        scopeLabel: row.servTypeId ? '当前子类' : '通用',
        serviceLabel: [...(feeServices.get(row.feeItemId) ?? [])].join('、')
      }))}
      selected={ids}
      onChange={setIds}
      onClose={onCancel}
      confirmDisabled={!productId || !!invalid || !chosen.length || chosen.length !== ids.length}
      onConfirm={() => productId && onConfirm(chosen, productId)}
      saving={saving}
      error={invalid ? '请先为「' + invalid.label + '」配置有效单位，再添加该费用。' : ''}
      emptyText={
        '暂无适用的费用项目。请在「业务收支项目」中配置' +
        (scope.typeId ? '通用或当前子类的' : '通用') +
        '费用，并确认已启用且可' +
        (scope.purchase ? '采购' : '销售') +
        '。'
      }
      loadError={
        error && <Alert type="error" title={error} action={<Button onClick={retry}>重试</Button>} />
      }
    >
      {optionsNotice}
      <Select<number>
        aria-label="产品服务"
        aria-required
        prefix="产品服务"
        placeholder={products.length ? '请选择共用产品服务' : '暂无可用产品服务'}
        disabled={saving || !products.length}
        className={styles.product}
        showSearch={{ optionFilterProp: 'label' }}
        options={products.map(({ id, displayName }) => ({ value: id, label: displayName }))}
        value={productId}
        onChange={setProduct}
      />
      {!!tabs.length && (
        <Tabs
          aria-label="基础服务"
          activeKey={service}
          onChange={setService}
          tabBarGutter={20}
          style={{ flex: 'none' }}
          items={[{ key: 'all', label: '全部' }, ...tabs]}
        />
      )}
    </FeePicker>
  )
}
