import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function ApBalancePage() {
  return (
    <DeskPage kind="ApBalance" resource="/report/ap-balance" columns={columns} mobile={mobile} />
  )
}
