import { hasCostName } from '@/api/Base/Serv4ItemCost'
import { loadPayTypes } from '@/api/Basc/Option'
import type { ResourceRow } from '@/types/Common/Resource'
import { widths } from './DesktopTable'
import MobileCards from './MobileCards'
import styles from './index.module.css'
import type { ServiceStatusFields } from '@/types/Base/Serv6Status'
import { useRelatedResource, useServiceText, useServiceStatusName } from '@/i18n/serviceLanguage'
import type { FeeItem } from '@/types/Finis/FeeItem'
import useFeeName from '@/components/useFeeName'
import { message } from 'antd'
import { resources } from '@/resources'
import CostPicker from './CostPicker'
import { ServiceItemPage } from '@/components/Service/ServiceItemPage'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '@/api'
import { loadFeeItems } from '@/api/Finis/FeeItemX'
import type { FeeItemX } from '@/types/Finis/FeeItemX'

function requireCosts() {
  const resource = resources.find((item) => item.key === 'serv4-item-costs')
  if (!resource) throw new Error('缺少产品服务费用')
  return resource
}

const definition = requireCosts()

export type Serv4ItemCostView = {
  id: number
  servKindId: number
  servItemId: number
  feeItemId: number
  isRequired: boolean
  feeItemDisplayName: string
  feeItemNames: Record<string, string>
} & ResourceRow &
  ServiceStatusFields
function toFee(row: Pick<FeeItemX, 'feeItemId' | 'feeItemDisplayName' | 'feeItemNames'>): FeeItem {
  return { id: row.feeItemId, displayName: row.feeItemDisplayName, names: row.feeItemNames }
}

export default function Serv4ItemCostPage() {
  const text = useServiceText()
  const costs = useRelatedResource('Serv4ItemCost', definition)
  const { feeOption, feeName } = useFeeName()
  function costName(row: Serv4ItemCostView) {
    return feeName(toFee(row))
  }
  const statusName = useServiceStatusName()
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
    loadPayTypes(ctrl.signal)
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
  const [feeRevision, setFeeRevision] = useState(0)
  const [feeItems, setFeeItems] = useState<FeeItemX[]>([])
  useEffect(() => {
    const controller = new AbortController()
    loadFeeItems(controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) setFeeItems(rows.filter(hasCostName))
      })
      .catch((reason) => {
        if (controller.signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          void navigate('/login', { replace: true })
        else message.error(reason instanceof Error ? reason.message : text('Serv4ItemCost.Failed'))
      })
    return () => controller.abort()
  }, [navigate, text, feeRevision])

  return (
    <ServiceItemPage<Serv4ItemCostView>
      generalLabel={text('Serv4ItemCost.General')}
      label={text('Serv4ItemCost.Label')}
      resource={{
        ...costs,
        fields: costs.fields.map((field) =>
          field.name === 'payType' ? { ...field, options: payTypes } : field
        )
      }}
      renderCreate={(service, close, saved, services) => (
        <CostPicker
          onLinked={() => setFeeRevision((n) => n + 1)}
          payTypes={payTypes}
          service={service}
          services={services}
          onClose={close}
          onSaved={saved}
        />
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
      statusName={statusName}
      widths={widths}
      details={(row) => (
        <MobileCards
          row={row}
          icon={styles.icon}
          title={costName(row)}
          statusName={statusName(row)}
          payTypes={payTypes}
        />
      )}
      savedRow={(id, body, editing) => {
        if (typeof body.isRequired !== 'boolean') return undefined
        if ((editing?.servStatusId ?? null) !== body.servStatusId) return undefined
        const match = feeItems.find(
          (item) =>
            item.servKindId === body.servKindId &&
            item.servItemId === body.servItemId &&
            item.feeItemId === body.feeItemId
        )
        const fee = match
          ? toFee(match)
          : editing && editing.feeItemId === body.feeItemId
            ? toFee(editing)
            : undefined
        return fee && typeof body.servKindId === 'number' && typeof body.servItemId === 'number'
          ? {
              ...editing,
              ...body,
              id,
              servKindId: body.servKindId,
              servItemId: body.servItemId,
              servStatusId: editing?.servStatusId ?? null,
              isRequired: body.isRequired,
              feeItemId: fee.id,
              feeItemNames: fee.names,
              feeItemDisplayName: fee.displayName
            }
          : undefined
      }}
    />
  )
}
