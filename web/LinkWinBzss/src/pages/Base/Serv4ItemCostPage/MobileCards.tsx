import type { Serv4ItemCostView } from './index'
import { Tag } from 'antd'
import guide from '@/components/Service/ServicesPage.module.css'

import { AccountBookOutlined } from '@ant-design/icons'
import { useServiceText } from '@/i18n/serviceLanguage'
export default function MobileCards({
  row,
  title,
  statusName,
  icon,
  payTypes
}: {
  row: Serv4ItemCostView
  title: string
  statusName: string
  icon: string | undefined
  payTypes: { value: number; label: string }[] | undefined
}) {
  const text = useServiceText()
  return (
    <>
      <div>
        <div className={guide.identity}>
          <AccountBookOutlined className={icon} />
          <strong dir="auto">{title}</strong>
        </div>
        <Tag color={row.isNecessary ? 'blue' : undefined}>
          {text(row.isNecessary ? 'Serv4ItemCost.Required' : 'Serv4ItemCost.Optional')}
        </Tag>
      </div>
      <p>
        {text('Serv4ItemCost.payType')}{' '}
        {payTypes?.find((x) => x.value === row.payType)?.label ??
          (typeof row.payType === 'number' || typeof row.payType === 'string' ? row.payType : '—')}
      </p>
      <p>
        {text('Serv4ItemCost.servStatusId')} <bdi>{statusName}</bdi>
      </p>
    </>
  )
}
