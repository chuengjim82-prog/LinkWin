import { useState } from 'react'
import { Alert, Button, Tabs } from 'antd'
import { uniqueQuoteFees } from '@/api/feeItemX'
import useFeeName from './useFeeName'
import FeePicker from '@/pages/FeeItemXPage/FeePicker'
import useQuoteFees, { type FeeChoice, type FeeScope } from './useQuoteFees'

type Props = {
  scope: FeeScope
  selected: FeeChoice[]
  onConfirm: (items: FeeChoice[]) => void
  onCancel: () => void
}
export default function BjFeePicker({ scope, selected, onConfirm, onCancel }: Props) {
  const { rows, options, error, retry } = useQuoteFees(scope)
  const [ids, setIds] = useState(() => selected.map((item) => item.value))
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
  const visible =
    rows &&
    uniqueQuoteFees(
      service === 'all' ? rows : rows.filter((row) => String(row.servItemId) === service),
      scope.typeId
    )
  const checked = new Set(ids)
  const chosen = options.filter((item) => checked.has(item.value))
  return (
    <FeePicker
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
        scopeLabel: row.servTypeId ? '当前子类' : '通用'
      }))}
      selected={ids}
      onChange={setIds}
      onClose={onCancel}
      confirmText={selected.length ? '确认选择' : '下一步'}
      confirmDisabled={!chosen.length || chosen.length !== ids.length}
      onConfirm={() => onConfirm(chosen)}
      saving={false}
      error=""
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
