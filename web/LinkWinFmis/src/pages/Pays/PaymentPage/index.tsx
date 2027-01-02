import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function PaymentPage() {
  return <DeskPage kind="Payment" resource="/pays/payment" columns={columns} mobile={mobile} />
}
