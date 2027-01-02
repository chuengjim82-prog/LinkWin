import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function SupplierStatementPage() {
  return (
    <DeskPage
      kind="SupplierStatement"
      resource="/pays/supplier-statement"
      columns={columns}
      mobile={mobile}
    />
  )
}
