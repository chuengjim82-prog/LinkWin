import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function ReceiptPage() {
  return <DeskPage kind="Receipt" resource="/recs/receipt" columns={columns} mobile={mobile} />
}
