import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function SupplierLedgerPage() {
  return (
    <DeskPage
      kind="SupplierLedger"
      resource="/pays/supplier-ledger"
      columns={columns}
      mobile={mobile}
    />
  )
}
