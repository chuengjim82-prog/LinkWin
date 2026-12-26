import { useRelatedResource, useServiceText } from '@/i18n/serviceLanguage'
import useFeeName, { type FeeItem } from '@/components/useFeeName'
import { Tag, message } from 'antd'
import { resources } from '@/resources'
import CostPicker from './CostPicker'
import { ServiceItemPage } from '@/components/Service/ServiceItemPage'
import guide from '@/components/Service/ServicesPage.module.css'
import styles from '@/components/Service/ServiceItemPage.module.css'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AccountBookOutlined } from '@ant-design/icons'
import { ApiError } from '@/api'
import { loadAll } from '@/api/loadAll'
import { viewPath } from '@/api/feeItemX'
import type { FeeItemX } from '@/types/feeItemX'

function requireCosts() {
  const resource = resources.find((item) => item.key === 'serv4-item-costs')
  if (!resource) throw new Error('缺少产品服务费用')
  return resource
}

const definition = requireCosts()

type Serv4ItemCostView = {
  id: number
  servItemId: number
  feeItemId: number
  feeItemDisplayName: string
  feeItemNames: Record<string, string>
} & Record<string, unknown>
function toFee(row: Pick<FeeItemX, 'feeItemId' | 'feeItemDisplayName' | 'feeItemNames'>): FeeItem {
  return { id: row.feeItemId, displayName: row.feeItemDisplayName, names: row.feeItemNames }
}

export default function CostPage() {
  const text = useServiceText()
  const costs = useRelatedResource('Serv4ItemCost', definition)
  const { feeOption, feeName } = useFeeName()
  function costName(row: Serv4ItemCostView) {
    return feeName(toFee(row))
  }
  const [payItems, setPayItems] = useState<(FeeItem & { itemCode: string })[]>()
  const payTypes = payItems?.flatMap((item) => {
    const code = item.itemCode.trim()
    const value = Number(code)
    if (
      !/^-?\d+$/.test(code) ||
      !Number.isSafeInteger(value) ||
      value < -2147483648 ||
      value > 2147483647
    )
      return []
    const { label, searchText } = feeOption(item)
    return [{ value, label: label || code, searchText: code + ' ' + searchText }]
  })
  const navigate = useNavigate()
  useEffect(() => {
    const ctrl = new AbortController()
    loadAll<FeeItem & { itemCode: string }>(
      '/base/api/basc/options/PayFeeType',
      undefined,
      ctrl.signal
    )
      .then((rows) => {
        if (!ctrl.signal.aborted) setPayItems(rows)
      })
      .catch((reason) => {
        if (ctrl.signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          void navigate('/login', { replace: true })
        else {
          setPayItems([])
          message.error(reason instanceof Error ? reason.message : text('Serv4ItemCost.Failed'))
        }
      })
    return () => ctrl.abort()
  }, [navigate, text])
  const [feeItems, setFeeItems] = useState<FeeItemX[]>([])
  useEffect(() => {
    const controller = new AbortController()
    loadAll<FeeItemX>(viewPath, {}, controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) setFeeItems(rows)
      })
      .catch((reason) => {
        if (controller.signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          navigate('/login', { replace: true })
        else message.error(reason instanceof Error ? reason.message : text('Serv4ItemCost.Failed'))
      })
    return () => controller.abort()
  }, [navigate, text])

  return (
    <ServiceItemPage<Serv4ItemCostView>
      label={text('Serv4ItemCost.Label')}
      resource={{
        ...costs,
        fields: costs.fields.map((field) =>
          field.name === 'payType' ? { ...field, options: payTypes } : field
        )
      }}
      renderCreate={(service, close, saved) => (
        <CostPicker payTypes={payTypes} service={service} onClose={close} onSaved={saved} />
      )}
      listPath={costs.path + '-view'}
      feeItemOptions={(service, editing) => {
        const fees = new Map<number, FeeItem>()
        for (const row of feeItems) {
          if (row.servKindId !== service.servKindId || row.servItemId !== service.id) continue
          fees.set(row.feeItemId, toFee(row))
        }
        const options = Array.from(fees.values(), feeOption)
        if (editing && editing.servItemId === service.id && !fees.has(editing.feeItemId)) {
          return [...options, { ...feeOption(toFee(editing)), disabled: true }]
        }
        return options
      }}
      name={costName}
      details={(row) => (
        <>
          <div>
            <div className={guide.identity}>
              <AccountBookOutlined className={styles.clip} />
              <strong dir="auto">{costName(row)}</strong>
            </div>
            <Tag color={row.isNecessary ? 'blue' : undefined}>
              {text(row.isNecessary ? 'Serv4ItemCost.Required' : 'Serv4ItemCost.Optional')}
            </Tag>
          </div>
          <p>
            {text('Serv4ItemCost.payType')}{' '}
            {payTypes?.find((x) => x.value === row.payType)?.label ?? String(row.payType ?? '—')}
          </p>
        </>
      )}
      savedRow={(id, body, editing) => {
        const match = feeItems.find(
          (item) => item.servItemId === body.servItemId && item.feeItemId === body.feeItemId
        )
        const fee = match
          ? toFee(match)
          : editing && editing.feeItemId === body.feeItemId
            ? toFee(editing)
            : undefined
        return fee && typeof body.servItemId === 'number'
          ? {
              ...editing,
              ...body,
              id,
              servItemId: body.servItemId,
              feeItemId: fee.id,
              feeItemNames: fee.names,
              feeItemDisplayName: fee.displayName
            }
          : undefined
      }}
    />
  )
}
