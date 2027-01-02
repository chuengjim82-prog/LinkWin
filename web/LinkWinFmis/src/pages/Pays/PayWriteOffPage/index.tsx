import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function PayWriteOffPage() {
  return (
    <DeskPage kind="PayWriteOff" resource="/pays/pay-write-off" columns={columns} mobile={mobile} />
  )
}
