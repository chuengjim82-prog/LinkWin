import { Tag, message } from 'antd'
import { resources } from '@/resources'
import { ServiceItemPage } from './ServiceItemPage'
import guide from './ServicesPage.module.css'
import styles from './ServiceItemPage.module.css'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AccountBookOutlined } from '@ant-design/icons'
import { ApiError, api } from '@/api'

function requireCosts() {
  const resource = resources.find((item) => item.key === 'serv4-item-costs')
  if (!resource) throw new Error('缺少产品服务费用')
  return resource
}

const costs = requireCosts()

type Serv4ItemCostView = {
  id: number
  servItemId: number
  feeItemId: number
  feeItemNameCn: string
  feeItemNameEn: string
} & Record<string, unknown>
type Page<T> = { items: T[]; total: number }
type FeeItem = { id: number; nameCn: string; nameEn: string }

async function loadFeeItems(signal: AbortSignal) {
  const items: FeeItem[] = []
  for (let page = 1; ; page++) {
    const data = await api<Page<FeeItem>>(`/bzss/api/base/fee-item?page=${page}&size=200`, {
      signal
    })
    if (!Number.isSafeInteger(data.total) || data.total < 0 || !Array.isArray(data.items)) {
      throw new Error('费用项目列表格式不正确')
    }
    items.push(...data.items)
    if (items.length >= data.total) return items
    if (!data.items.length) throw new Error('费用项目列表不完整')
  }
}

function feeLabel(item: FeeItem) {
  return item.nameEn ? `${item.nameCn}（${item.nameEn}）` : item.nameCn
}

function feeName(row: Serv4ItemCostView) {
  return row.feeItemNameEn ? `${row.feeItemNameCn}（${row.feeItemNameEn}）` : row.feeItemNameCn
}

export function CostPage() {
  const navigate = useNavigate()
  const [feeItems, setFeeItems] = useState<FeeItem[]>([])
  useEffect(() => {
    const controller = new AbortController()
    loadFeeItems(controller.signal)
      .then((rows) => {
        if (!controller.signal.aborted) setFeeItems(rows)
      })
      .catch((reason) => {
        if (controller.signal.aborted) return
        if (reason instanceof ApiError && reason.status === 401)
          navigate('/login', { replace: true })
        else message.error(reason instanceof Error ? reason.message : '费用项目加载失败')
      })
    return () => controller.abort()
  }, [navigate])

  return (
    <ServiceItemPage<Serv4ItemCostView>
      label="费用"
      moreFields={['isNecessary', 'remark']}
      resource={costs}
      listPath={costs.path + '-view'}
      feeItemOptions={feeItems.map((row) => ({ value: row.id, label: feeLabel(row) }))}
      name={feeName}
      details={(row) => (
        <>
          <div>
            <div className={guide.identity}>
              <AccountBookOutlined className={styles.clip} />
              <strong>{row.feeItemNameCn}</strong>
            </div>
            <Tag color={row.isNecessary ? 'blue' : undefined}>
              {row.isNecessary ? '必缴' : '非必缴'}
            </Tag>
          </div>
          {row.feeItemNameEn && <p>{row.feeItemNameEn}</p>}
          <p>缴费类型 {String(row.payType ?? '—')}</p>
        </>
      )}
      savedRow={(id, body, editing) => {
        const fee = feeItems.find((item) => item.id === body.feeItemId)
        return fee && typeof body.servItemId === 'number'
          ? {
              ...editing,
              ...body,
              id,
              servItemId: body.servItemId,
              feeItemId: fee.id,
              feeItemNameCn: fee.nameCn,
              feeItemNameEn: fee.nameEn
            }
          : undefined
      }}
    />
  )
}
