import type { ListColumn } from '@shared/components/DataList'
import type { OrderRow } from '@/types/Common/Settlement'
import { tr, statuses } from '@/i18n/settlement'
import { Bills } from '@/components/Settlement/Bills'
export function desktopColumns(): ListColumn<OrderRow>[] {
  return [
    { key: 'number', title: tr('订单号'), render: (r) => r.number },
    { key: 'bill', title: tr('提单号'), render: (r) => r.bill },
    { key: 'customer', title: tr('客户'), render: (r) => r.customer },
    { key: 'product', title: tr('产品服务'), render: (r) => r.product },
    { key: 'status', title: tr('确认状态'), render: (r) => tr(statuses[r.status]) },
    { key: 'bills', title: tr('结算明细'), width: 300, render: (r) => <Bills row={r} side="AP" /> },
    { key: 'by', title: tr('经办人'), render: (r) => r.by }
  ]
}
