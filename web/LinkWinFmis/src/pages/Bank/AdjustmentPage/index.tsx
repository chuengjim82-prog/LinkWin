import DeskPage from '@/components/DeskPage'
import { columns } from './DesktopTable'
import { mobile } from './MobileCards'
export default function AdjustmentPage() {
  return (
    <DeskPage kind="Adjustment" resource="/bank/adjustment" columns={columns} mobile={mobile} />
  )
}
