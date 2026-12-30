import { useFunctionAccess } from '@shared/useFunctionAccess'
import useLanguage from '@shared/i18n/useLanguage'
import useQuoteText from '@/i18n/useQuoteText'
import { useState, type ReactNode } from 'react'
import { Alert, Button, Tabs } from 'antd'
import { uniqueQuoteFees } from '@/api/Finis/FeeItemX'
import useFeeName from '@/components/useFeeName'
import FeePicker from '@/components/Service/FeePicker'
import useQuoteFees, { type FeeChoice, type FeeScope } from './useQuoteFees'

type Props = {
  editInfo: () => void
  scope: FeeScope
  optionsNotice?: ReactNode
  saving: boolean
  onConfirm: (items: FeeChoice[]) => void
  onCancel: () => void
}
export default function BjFeePicker({
  editInfo,
  scope,
  saving,
  onConfirm,
  onCancel,
  optionsNotice
}: Props) {
  const { rows, options, error, retry } = useQuoteFees(scope)
  const [ids, setIds] = useState<number[]>([])
  const [service, setService] = useState('all')
  const can = useFunctionAccess()
  const text = useQuoteText()
  const { ui } = useLanguage()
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
        : text('None')
    }))
  const filtered =
    service === 'all' ? rows : rows?.filter((row) => String(row.servItemId) === service)
  const visible = filtered && uniqueQuoteFees(filtered, scope.typeId)
  const labels = new Map(tabs.map((tab) => [tab.key, tab.label]))
  const feeServices = new Map<number, Set<string>>()
  for (const row of filtered ?? []) {
    const names = feeServices.get(row.feeItemId) ?? new Set<string>()
    names.add(labels.get(String(row.servItemId)) ?? text('None'))
    feeServices.set(row.feeItemId, names)
  }
  const checked = new Set(ids)
  const chosen = options.filter((item) => checked.has(item.value))
  const invalid = chosen.find((item) => !item.unit.trim() || item.unit.length > 50)
  return (
    <FeePicker
      compact
      title={text('SelectFees')}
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
        scopeLabel: row.servTypeId ? text('Scope') : text('Generic'),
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
      error={invalid ? text('InvalidFee', { name: invalid.label }) : ''}
      emptyText={scope.productId ? text('NoFees') : text('ChooseProduct')}
      loadError={
        error && (
          <Alert
            type="error"
            title={error}
            action={<Button onClick={retry}>{ui('Button.TryAgain')}</Button>}
          />
        )
      }
    >
      {optionsNotice}
      {!scope.productId && can('edit') && can('update') && (
        <Button type="primary" onClick={editInfo}>
          {text('EditInfo')}
        </Button>
      )}
      {!!tabs.length && (
        <Tabs
          aria-label={text('Service')}
          activeKey={service}
          onChange={setService}
          tabBarGutter={20}
          style={{ flex: 'none' }}
          items={[{ key: 'all', label: text('All') }, ...tabs]}
        />
      )}
    </FeePicker>
  )
}
