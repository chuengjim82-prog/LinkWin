import type { ReactNode } from 'react'
import type { ListColumn } from '@shared/components/DataList'
import type { AccountFund } from '@/types/Bzss/AccountFund'

export default function MobileCards({
  row,
  columns,
  actions
}: {
  row: AccountFund
  columns: ListColumn<AccountFund>[]
  actions: ReactNode
}) {
  return (
    <>
      <header>
        <strong>{row.shortName}</strong>
        <bdi>
          {row.currency} {row.calcAmount}
        </bdi>
      </header>
      {columns
        .filter((c) =>
          [
            'statusi',
            'companyId',
            'openDate',
            'openAmount',
            'tranAmount',
            'frozenAmount',
            'lastPostingTime',
            'lastReconcileDate',
            'needApprove',
            'accountType',
            'accountName',
            'accountNum',
            'accountBank',
            'approveType',
            'lastBankDate'
          ].includes(c.key)
        )
        .map((c) => (
          <div key={c.key}>
            {c.title} · {c.render(row)}
          </div>
        ))}
      <footer>
        #{row.id}
        {actions}
      </footer>
    </>
  )
}
