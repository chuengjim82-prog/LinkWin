import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function CustomerLedgerPage() {
  return (
    <DeskPage
      kind="CustomerLedger"
      resource="/recs/customer-ledger"
      columns={columns}
      mobile={mobile}
    />
  )
}
