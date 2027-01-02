import type { OrderRow, Side } from '@/types/Common/Settlement'
import { tr } from '@/i18n/settlement'
export function Bills({ row, side }: { row: OrderRow; side: Side }) {
  return row.bills?.length
    ? row.bills.map((b) => (
        <div key={b.Id}>
          {side}
          {b.Id} · {b.Party} ·{' '}
          <b>
            {b.Currency} {b.Amount.toFixed(2)}
          </b>
          {side === 'AP' && (
            <div>
              {tr('剩余待付')} {(b.Amount - b.Paid).toFixed(2)}
            </div>
          )}
        </div>
      ))
    : '—'
}
