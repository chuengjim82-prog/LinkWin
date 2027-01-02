import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function PayablePage() {
  return <DeskPage kind="Payable" resource="/pays/payable" columns={columns} mobile={mobile} />
}
