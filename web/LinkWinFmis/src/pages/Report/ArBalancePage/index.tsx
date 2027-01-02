import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function ArBalancePage() {
  return (
    <DeskPage kind="ArBalance" resource="/report/ar-balance" columns={columns} mobile={mobile} />
  )
}
