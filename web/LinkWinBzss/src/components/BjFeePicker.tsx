import { useState, type ReactNode } from 'react'
import { Alert, Button, Tabs } from 'antd'
import { uniqueQuoteFees } from '@/api/feeItemX'
import useFeeName from './useFeeName'
import FeePicker from '@/pages/FeeItemXPage/FeePicker'
import useQuoteFees, { type FeeChoice, type FeeScope } from './useQuoteFees'

type Props = {
  scope: FeeScope
  optionsNotice?: ReactNode
  saving: boolean
  onConfirm: (items: FeeChoice[]) => void
  onCancel: () => void
}
export default function BjFeePicker({ scope, saving, onConfirm, onCancel, optionsNotice }: Props) {
  const { rows, options, error, retry } = useQuoteFees(scope)
  const [ids, setIds] = useState<number[]>([])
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
      confirmDisabled={
        !scope.productId || !!invalid || !chosen.length || chosen.length !== ids.length
      }
      onConfirm={() => onConfirm(chosen)}
      saving={saving}
      error={invalid ? '请先为「' + invalid.label + '」配置有效单位，再添加该费用。' : ''}
      emptyText={
        scope.productId
          ? '暂无适用的费用项目，请检查产品服务组成及业务收支项目配置。'
          : '请先编辑报价信息，补选产品服务。'
      }
      loadError={
        error && <Alert type="error" title={error} action={<Button onClick={retry}>重试</Button>} />
      }
    >
      {optionsNotice}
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
