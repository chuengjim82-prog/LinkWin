import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function FinanceDeskPage() {
  return <DeskPage kind="Desk" resource="/fins/desk" columns={columns} mobile={mobile} />
}
