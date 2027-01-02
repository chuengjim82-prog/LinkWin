import type { OrderRow } from '@/types/Common/Settlement'
import { tr, statuses } from '@/i18n/settlement'
import { Bills } from '@/components/Settlement/Bills'
export default function MobileCards({ row }: { row: OrderRow }) {
  return (
    <>
      <strong>
        {row.number} · {tr(statuses[row.status])}
      </strong>
      <div>
        {row.bill} · {row.customer}
      </div>
      <div>{row.product}</div>
      <Bills side="AR" row={row} />
    </>
  )
}
