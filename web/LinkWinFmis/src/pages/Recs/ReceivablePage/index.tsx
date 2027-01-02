import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function ReceivablePage() {
  return (
    <DeskPage kind="Receivable" resource="/recs/receivable" columns={columns} mobile={mobile} />
  )
}
