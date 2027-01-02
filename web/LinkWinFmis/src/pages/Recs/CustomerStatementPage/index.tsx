import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function CustomerStatementPage() {
  return (
    <DeskPage
      kind="CustomerStatement"
      resource="/recs/customer-statement"
      columns={columns}
      mobile={mobile}
    />
  )
}
